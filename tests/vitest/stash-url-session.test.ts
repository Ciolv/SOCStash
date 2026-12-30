// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import type { Port } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import {
  createUrlSessions,
  type UrlEditorMessage,
  type UrlEditOutcome,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/url-session.js";

const expected = { expectedUrl: null, expectedSource: null, url: null };
const url = "https://example.test/record";

function fixture() {
  let receive: (message: UrlEditorMessage) => void = () => undefined;
  let disconnect = () => {};
  const data = new Map<string, unknown>();
  const commit = vi
    .fn<(command: unknown) => Promise<UrlEditOutcome>>()
    .mockResolvedValue({ status: "Saved" });
  const session = createUrlSessions(commit, {
    get: async (key) => ({ [key]: data.get(key) }),
    set: async (entries) => {
      Object.entries(entries).forEach(([key, value]) => data.set(key, value));
    },
    remove: async (key) => {
      data.delete(key);
    },
  });
  const port = {
    postMessage: vi.fn(),
    onMessage: {
      addListener: (listener: typeof receive) => {
        receive = listener;
      },
    },
    onDisconnect: {
      addListener: (listener: typeof disconnect) => {
        disconnect = listener;
      },
    },
  };
  session.connect(port as unknown as Port);
  receive({ type: "url-edit-begin", id: "target", windowId: 7, expected });
  return {
    commit,
    response: port.postMessage,
    input: (value: string | null, removedCredentials = false) =>
      receive({
        type: "url-edit-input",
        draft: value === null ? null : { url: value, removedCredentials },
      }),
    command: (type: "url-edit-cancel" | "url-edit-save") => receive({ type }),
    close: () => disconnect(),
    recovery: (windowId = 7) => session.takeRecovery(windowId),
  };
}

it("saves only the last sanitized input and retains a one-shot credential notice", async () => {
  const panel = fixture();
  panel.input(null);
  panel.input(url, true);
  panel.close();
  expect(await panel.recovery(8)).toBeUndefined();
  expect(await panel.recovery()).toMatchObject({
    status: "Saved",
    removedCredentials: true,
  });
  expect(await panel.recovery()).toBeUndefined();
  expect(panel.commit).toHaveBeenCalledExactlyOnceWith({
    type: "stash-url-edit",
    id: "target",
    urlEdit: { ...expected, url },
  });
});

it("does not commit an invalid draft or replay a canceled or pending save", async () => {
  const invalid = fixture();
  invalid.input("https://user:password@example.test/");
  invalid.close();
  expect(await invalid.recovery()).toEqual({ status: "Invalid" });
  expect(invalid.commit).not.toHaveBeenCalled();

  const canceled = fixture();
  canceled.input(url);
  canceled.command("url-edit-cancel");
  canceled.close();
  expect(await canceled.recovery()).toBeUndefined();
  expect(canceled.commit).not.toHaveBeenCalled();

  const inFlight = fixture();
  const reply = Promise.withResolvers<UrlEditOutcome>();
  inFlight.commit.mockReturnValue(reply.promise);
  inFlight.input(url);
  inFlight.command("url-edit-save");
  inFlight.close();
  reply.resolve({ status: "Conflict" });
  expect(await inFlight.recovery()).toMatchObject({ status: "Conflict" });
  expect(inFlight.commit).toHaveBeenCalledOnce();
});

it("forwards the insertion decision once to the editor or its window recovery", async () => {
  const insertion = { id: "target", url };
  const editor = fixture();
  editor.commit.mockResolvedValue({ status: "Saved", insertion });
  editor.input(url);
  editor.command("url-edit-save");
  await vi.waitFor(() =>
    expect(editor.response).toHaveBeenCalledWith({
      type: "url-edit-result",
      result: expect.objectContaining({ status: "Saved", insertion }),
    }),
  );
  editor.close();
  expect(await editor.recovery()).toBeUndefined();

  const closing = fixture();
  closing.commit.mockResolvedValue({ status: "Saved", insertion });
  closing.input(url);
  closing.close();
  expect(await closing.recovery(8)).toBeUndefined();
  expect(await closing.recovery()).toMatchObject({
    status: "Saved",
    insertion,
  });
  expect(await closing.recovery()).toBeUndefined();
});
