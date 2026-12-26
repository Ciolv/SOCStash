// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import {
  createEditorRecovery,
  type RecoveryStorage,
} from "./editor-recovery.js";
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
  storage: RecoveryStorage,
) {
  const { close, takeRecovery } = createEditorRecovery(
    "pairEditNotice",
    storage,
  );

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
        const { id, edit, type, noteVersion } = message.command;
        if (type !== "stash-edit" && type !== "stash-delete-duplicate") return;
        pending = save({ type, id, edit, noteVersion });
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
      const final = pending ?? save({ type: "stash-edit", id, edit });
      close(windowId, async () => {
        const { status } = await final;
        return status === "Saved" ? undefined : (status ?? "Failed");
      });
    });
  }
  return { connect, takeRecovery };
}
