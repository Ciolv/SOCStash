// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import type { Port } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import {
  createPairSessions,
  type PairEditorMessage,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/pair-session.js";

function fixture() {
  let receive: (message: PairEditorMessage) => void = () => undefined;
  let disconnect = () => {};
  const data = new Map<string, unknown>();
  const commit = vi
    .fn<(command: unknown) => Promise<{ status: string }>>()
    .mockResolvedValue({ status: "Saved" });
  const session = createPairSessions(commit, {
    get: async (key) => ({ [key]: data.get(key) }),
    set: async (entries) => {
      Object.entries(entries).forEach(([key, value]) => data.set(key, value));
    },
    remove: async (key) => {
      data.delete(key);
    },
  });
  const port = {
    disconnect: vi.fn(),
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
  const edit = {
    seq: 2,
    expectedKey: "ip",
    expectedValue: "a",
    key: "ip",
    value: "b",
  };
  const command = { type: "stash-edit" as const, id: "stash", edit };
  const input = (value: string) =>
    receive({
      type: "pair-input",
      windowId: 7,
      id: "stash",
      edit: { ...edit, value },
    });
  return {
    input,
    commit,
    close: () => disconnect(),
    receive: (message: PairEditorMessage) => receive(message),
    recovery: session.takeRecovery,
    command,
  };
}

it("saves the last draft with original expectations at disconnect", async () => {
  const p = fixture();
  p.input("old");
  p.input("b");
  p.close();
  expect(await p.recovery(7)).toBeUndefined();
  expect(p.commit).toHaveBeenCalledExactlyOnceWith(p.command);
});

it("discards a canceled mirror", async () => {
  const p = fixture();
  p.input("b");
  p.receive({ type: "pair-cancel" });
  p.close();
  await p.recovery(7);
  expect(p.commit).not.toHaveBeenCalled();
});

it.each(["Duplicate", "Conflict", "InvalidKey", "Failed"])(
  "reports %s once to the same window",
  async (status) => {
    const p = fixture();
    if (status === "Failed") p.commit.mockRejectedValue(new Error("quota"));
    else p.commit.mockResolvedValue({ status });
    p.input("b");
    p.close();
    expect(await p.recovery(9)).toBeUndefined();
    expect(await p.recovery(7)).toBe(status);
    expect(await p.recovery(7)).toBeUndefined();
  },
);

it("waits for the foreground transaction instead of repeating it", async () => {
  const p = fixture();
  p.commit.mockResolvedValue({ status: "Conflict" });
  p.input("b");
  p.receive({ type: "pair-submit", command: p.command });
  p.close();
  expect(await p.recovery(7)).toBe("Conflict");
  expect(p.commit).toHaveBeenCalledTimes(1);
});
