// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import type { Port } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import {
  createRenameSessions,
  type RenameMessage,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/rename-session.js";

function fixture() {
  let onMessage: Parameters<Port["onMessage"]["addListener"]>[0] = () => {};
  let onDisconnect = () => {};
  const port: Port = {
    name: "stash-rename",
    disconnect: () => onDisconnect(),
    postMessage: vi.fn(),
    onMessage: {
      addListener: (listener) => {
        onMessage = listener;
      },
    },
    onDisconnect: {
      addListener: (listener) => {
        onDisconnect = listener;
      },
    },
  };
  const notices = new Map<string, unknown>();
  const commit = vi
    .fn<(command: unknown) => Promise<{ status: string }>>()
    .mockResolvedValue({ status: "Saved" });
  const sessions = createRenameSessions(commit, {
    get: async (key) => ({ [key]: notices.get(key) }),
    set: async (value) => {
      for (const [key, notice] of Object.entries(value))
        notices.set(key, notice);
    },
    remove: async (key) => {
      notices.delete(key);
    },
  });
  const send = (message: RenameMessage) => onMessage(message);
  sessions.connect(port);
  send({
    type: "begin-rename",
    id: "stash",
    windowId: 7,
    name: "",
    expectedName: null,
  });
  return { send, port, commit, sessions };
}

it("finalizes only the latest input on disconnect", async () => {
  const { send, port, commit, sessions } = fixture();
  send({ type: "rename-input", name: "partial" });
  send({ type: "rename-input", name: "latest" });
  expect(commit).not.toHaveBeenCalled();
  port.disconnect();
  expect(await sessions.takeRecovery(7)).toBeUndefined();
  expect(commit).toHaveBeenCalledExactlyOnceWith({
    type: "stash-rename",
    id: "stash",
    rename: { name: "latest", expectedName: null },
  });
});

it("does not replay a pending explicit save or a canceled edit", async () => {
  const saved = fixture();
  const reply = Promise.withResolvers<{ status: string }>();
  saved.commit.mockReturnValue(reply.promise);
  saved.send({ type: "save-rename", name: "saved" });
  saved.port.disconnect();
  reply.resolve({ status: "Saved" });
  expect(await saved.sessions.takeRecovery(7)).toBeUndefined();
  expect(saved.commit).toHaveBeenCalledOnce();

  const canceled = fixture();
  canceled.send({ type: "rename-input", name: "discarded" });
  canceled.send({ type: "cancel-rename" });
  canceled.port.disconnect();
  expect(canceled.commit).not.toHaveBeenCalled();
});

it.each(["InvalidName", "Conflict", "Failed"])(
  "returns a one-shot %s notice only to the same window",
  async (status) => {
    const { send, port, commit, sessions } = fixture();
    if (status === "Failed")
      commit.mockRejectedValue(new Error("storage rejected the write"));
    else commit.mockResolvedValue({ status });
    send({ type: "rename-input", name: "draft" });
    port.disconnect();
    expect(await sessions.takeRecovery(8)).toBeUndefined();
    expect(await sessions.takeRecovery(7)).toEqual({
      stashId: "stash",
      expectedName: null,
      name: status === "InvalidName" ? "" : "draft",
      status,
    });
    expect(await sessions.takeRecovery(7)).toBeUndefined();
    expect(commit).toHaveBeenCalledOnce();
  },
);
