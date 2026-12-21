// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Port } from "../activation/firefox.js";
import type { StashRequest } from "./store.js";

export const pairPort = "stash-pair-editor";
type Command = Extract<
  StashRequest,
  { type: "stash-edit" | "stash-delete-duplicate" }
>;
type Draft = Omit<Command, "type"> & { type: "pair-input"; windowId: number };
export type PairEditorMessage =
  | Draft
  | { type: "pair-cancel" }
  | { type: "pair-submit"; command: Command }
  | { type: "pair-result"; result: { status?: string } };

export function createPairSessions(
  commit: (command: Command) => Promise<{ status?: string }>,
  storage: Pick<typeof browser.storage.session, "get" | "set" | "remove">,
) {
  const closing = new Map<number, Promise<void>>();
  const key = (id: number) => `pairEditNotice:${id}`;
  async function takeRecovery(windowId: number) {
    await closing.get(windowId);
    const name = key(windowId);
    const status = (await storage.get(name))[name];
    if (status) await storage.remove(name);
    return status;
  }
  function connect(port: Port) {
    let draft: Draft | undefined;
    let pending: Promise<{ status?: string }> | undefined;
    let closed = false;
    const save = (command: Command) =>
      commit(command).catch(() => ({ status: "Failed" }));
    port.onMessage.addListener((message) => {
      if (closed || pending) return;
      if (message.type === "pair-input") draft = message;
      if (message.type === "pair-cancel") {
        draft = undefined;
        port.disconnect();
      }
      if (message.type === "pair-submit" && draft) {
        const { id, edit, type } = message.command;
        if (type !== "stash-edit" && type !== "stash-delete-duplicate") return;
        pending = save({ type, id, edit });
        void pending.then((result) => {
          if (closed) return;
          pending = undefined;
          if (result.status === "Saved") draft = undefined;
          port.postMessage({ type: "pair-result", result });
        });
      }
    });
    port.onDisconnect.addListener(() => {
      closed = true;
      if (!draft) return;
      const { id, edit, windowId } = draft;
      const previous = closing.get(windowId);
      const final = pending ?? save({ type: "stash-edit", id, edit });
      const done = (async () => {
        await previous;
        const { status } = await final;
        if (status !== "Saved")
          await storage.set({ [key(windowId)]: status ?? "Failed" });
      })().catch(console.error);
      closing.set(windowId, done);
      void done.then(() => {
        if (closing.get(windowId) === done) closing.delete(windowId);
      });
    });
  }
  return { connect, takeRecovery };
}
