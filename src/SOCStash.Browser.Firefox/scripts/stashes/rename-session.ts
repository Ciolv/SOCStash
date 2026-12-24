// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import {
  createEditorRecovery,
  type RecoveryStorage,
} from "./editor-recovery.js";
import type { Port } from "../activation/firefox.js";
import type { StashRequest } from "./store.js";

export const renamePort = "stash-rename";
type Rename = Extract<StashRequest, { type: "stash-rename" }>;

export type RenameMessage =
  | {
      type: "begin-rename";
      windowId: number;
      id: string;
      expectedName: string | null;
      name: string;
    }
  | { type: "rename-input" | "save-rename"; name: string }
  | { type: "cancel-rename" };

export type RenameReply = { type: "rename-result"; status: string };
export type RenameRecovery = {
  stashId: string;
  expectedName: string | null;
  name: string;
  status: string;
};

export function createRenameSessions(
  commit: (command: Rename) => Promise<{ status?: string }>,
  storage: RecoveryStorage,
) {
  const { close, takeRecovery } = createEditorRecovery(
    "stashRenameRecovery",
    storage,
  );

  function connect(port: Port) {
    let draft: Extract<RenameMessage, { type: "begin-rename" }> | undefined;
    let pending: Promise<string> | undefined;
    let finished = false;
    let disconnected = false;

    async function save(current: NonNullable<typeof draft>) {
      try {
        const { status } = await commit({
          type: "stash-rename",
          id: current.id,
          rename: { expectedName: current.expectedName, name: current.name },
        });
        return status ?? "Failed";
      } catch {
        return "Failed";
      }
    }

    function respond(status: string) {
      if (!disconnected) port.postMessage({ type: "rename-result", status });
    }

    port.onMessage.addListener((message) => {
      if (message.type === "begin-rename" && !draft) {
        draft = message;
      } else if (draft && !finished && !pending) {
        if (message.type === "rename-input") {
          draft.name = message.name;
        } else if (message.type === "cancel-rename") {
          finished = true;
          respond("Canceled");
        } else if (message.type === "save-rename") {
          draft.name = message.name;
          pending = save(draft).then((status) => {
            pending = undefined;
            finished = status === "Saved" || status === "Missing";
            respond(status);
            return status;
          });
        }
      }
    });

    port.onDisconnect.addListener(() => {
      disconnected = true;
      if (!draft || finished) return;
      const current = draft;
      const inFlight = pending;
      close(current.windowId, async () => {
        const status = await (inFlight ?? save(current));
        if (status === "Saved" || status === "Missing") return;
        return {
          stashId: current.id,
          expectedName: current.expectedName,
          name: status === "InvalidName" ? "" : current.name,
          status,
        } satisfies RenameRecovery;
      });
    });
  }

  return { connect, takeRecovery };
}
