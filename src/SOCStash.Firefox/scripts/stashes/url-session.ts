// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Port } from "../activation/firefox.js";
import type { StashRequest, UrlEdit } from "./store.js";
import { sanitizeStashUrl, type SanitizedUrl } from "./url.js";

export const urlEditorPort = "stash-url-editor";

export type UrlEditOutcome = {
  status?: string;
  stashNumber?: number;
  stashName?: string | null;
  removedCredentials?: boolean;
};

export type UrlEditorMessage =
  | { type: "url-edit-begin"; windowId: number; id: string; expected: UrlEdit }
  | { type: "url-edit-input"; draft: SanitizedUrl | null }
  | { type: "url-edit-save" | "url-edit-cancel" }
  | { type: "url-edit-result"; result: UrlEditOutcome };

export function createUrlSessions(
  commit: (
    command: Extract<StashRequest, { type: "stash-url-edit" }>,
  ) => Promise<UrlEditOutcome>,
  storage: Pick<typeof browser.storage.session, "get" | "set" | "remove">,
) {
  const closing = new Map<number, Promise<void>>();
  const key = (windowId: number) => `stashUrlRecovery:${windowId}`;

  async function takeRecovery(windowId: number) {
    await closing.get(windowId);
    const entry = key(windowId);
    const result = (await storage.get(entry))[entry];
    if (result) await storage.remove(entry);
    return result;
  }

  function connect(port: Port) {
    let target:
      Extract<UrlEditorMessage, { type: "url-edit-begin" }> | undefined;
    let draft: SanitizedUrl | null | undefined;
    let pending: Promise<UrlEditOutcome> | undefined;
    let finished = false;
    let disconnected = false;

    async function save(): Promise<UrlEditOutcome> {
      if (!target || draft === undefined) return { status: "Saved" };
      if (!draft) return { status: "Invalid" };
      const checked = sanitizeStashUrl(draft.url);
      if (!checked || checked.removedCredentials) return { status: "Invalid" };
      try {
        const { status, stashName, stashNumber } = await commit({
          type: "stash-url-edit",
          id: target.id,
          urlEdit: { ...target.expected, url: checked.url },
        });
        return {
          status,
          stashName,
          stashNumber,
          removedCredentials: draft.removedCredentials,
        };
      } catch {
        return { status: "Failed" };
      }
    }

    function respond(result: UrlEditOutcome) {
      if (!disconnected) port.postMessage({ type: "url-edit-result", result });
    }

    port.onMessage.addListener((message) => {
      if (message.type === "url-edit-begin" && !target) {
        target = message;
      } else if (target && !finished && !pending) {
        if (message.type === "url-edit-input") draft = message.draft;
        if (message.type === "url-edit-cancel") {
          finished = true;
          respond({ status: "Canceled" });
        }
        if (message.type === "url-edit-save") {
          pending = save().then((result) => {
            pending = undefined;
            finished = result.status === "Saved" || result.status === "Missing";
            respond(result);
            return result;
          });
        }
      }
    });

    port.onDisconnect.addListener(() => {
      disconnected = true;
      if (!target || finished || draft === undefined) return;
      const { windowId } = target;
      const previous = closing.get(windowId);
      const inFlight = pending;
      const outcome = (async () => {
        await previous;
        const result = await (inFlight ?? save());
        if (result.status !== "Saved" || result.removedCredentials)
          await storage.set({ [key(windowId)]: result });
      })().catch(console.error);
      closing.set(windowId, outcome);
      void outcome.then(() => {
        if (closing.get(windowId) === outcome) closing.delete(windowId);
      });
    });
  }

  return { connect, takeRecovery };
}
