// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { createOperationQueue } from "../operation-queue.js";
import type { createCoordinator } from "./coordinator.js";
import type { ActivationRequest, FirefoxApi, Port } from "./firefox.js";
import { expand, hostScope, patternForUrl } from "./plan.js";

type Intent = {
  pattern: string;
  tabId: number;
  documentId: string;
  scope: string;
};

export function createToolbar(
  api: FirefoxApi,
  coordinator: ReturnType<typeof createCoordinator>,
  instruments: Map<string, Set<Port>>,
) {
  const enqueue = createOperationQueue();
  const notices = new Set<string>();
  const key = "toolbarConfirmations";
  let pending: Intent[] | undefined;

  async function intents(): Promise<Intent[]> {
    pending ??=
      ((await api.storage.session.get(key))[key] as Intent[] | undefined) ?? [];
    return pending;
  }

  async function replace(next: Intent[]) {
    if (next.length) await api.storage.session.set({ [key]: next });
    else await api.storage.session.remove(key);
    pending = next;
  }

  async function discard(matches: (intent: Intent) => boolean) {
    const current = await intents();
    const removed = current.find(matches);
    if (removed) await replace(current.filter((intent) => !matches(intent)));
    return removed;
  }

  function ready(documentId: string, port: Port) {
    if (!notices.has(documentId)) return;
    try {
      port.postMessage({
        type: "page-feedback",
        text: api.i18n.getMessage("active"),
        outcome: "success",
      });
      notices.delete(documentId);
    } catch {
      // A stale port may disconnect just as the current checker connects.
    }
  }

  async function complete(intent: Intent) {
    const { pattern, documentId, tabId } = intent;
    const frame = await api.webNavigation
      .getFrame({ tabId, frameId: 0 })
      .catch(() => null);
    if (
      frame?.documentId !== documentId ||
      patternForUrl(frame.url) !== pattern
    )
      return;
    const entries = await coordinator.request({
      type: "activation-save",
      pattern,
      granted: true,
    });
    if (
      !entries.some(
        (entry) => entry.pattern === pattern && entry.status === "active",
      )
    )
      return;
    // The URL checker may connect before or after injection finishes.
    notices.add(documentId);
    for (const port of instruments.get(documentId) ?? [])
      ready(documentId, port);
    if (notices.has(documentId))
      setTimeout(() => notices.delete(documentId), 10000);
  }

  // The popup is destroyed when Firefox takes focus. Keep only the pending
  // confirmation in session storage so an idle event page can resume it.
  function begin(pattern: string, tabId: number) {
    return enqueue(async () => {
      const scope = hostScope(pattern);
      if (!scope) return;
      const frame = await api.webNavigation.getFrame({ tabId, frameId: 0 });
      if (!frame || patternForUrl(frame.url) !== pattern) return;
      const intent = {
        pattern,
        tabId,
        documentId: frame.documentId,
        scope,
      };
      await discard((i) => i.scope === scope || i.tabId === tabId);
      // Covers pre-existing access and a grant delivered before this message.
      if (await api.permissions.contains({ origins: [scope] }))
        return complete(intent);
      await replace([...(await intents()), intent]);
    });
  }

  function granted(scope: string) {
    return enqueue(async () => {
      const intent = await discard((i) => i.scope === scope);
      if (intent && (await api.permissions.contains({ origins: [scope] })))
        await complete(intent);
    });
  }

  function inspect(pattern: string, tabId: number) {
    return enqueue(async () => {
      // Firefox has no onDenied event. Reopening ends an unanswered
      // confirmation without creating an allowlist entry for a future grant.
      const intent = await discard(
        (i) => i.tabId === tabId || i.scope === hostScope(pattern),
      );
      const sameSite = intent?.pattern === pattern && intent.tabId === tabId;
      const granted =
        sameSite &&
        (await api.permissions.contains({ origins: [intent.scope] }));
      // If the popup beats onAdded, require that exact Firefox origin. A
      // broader permission may satisfy contains without confirming this site.
      if (
        granted &&
        (await api.permissions.getAll()).origins?.includes(intent.scope)
      )
        await complete(intent);
      const entries = await coordinator.request({ type: "activation-list" });
      if (
        sameSite &&
        !granted &&
        !entries.some((entry) => entry.pattern === pattern)
      )
        entries.push({ pattern, status: "denied" });
      return entries;
    });
  }

  function request(message: ActivationRequest) {
    return enqueue(async () => {
      if (
        message.type === "activation-begin" ||
        message.type === "activation-remove"
      ) {
        const scopes = expand(message.pattern).map(hostScope);
        await discard((i) => scopes.includes(i.scope));
      }
      return coordinator.request(message);
    });
  }

  function navigation(tabId: number) {
    return enqueue(() => discard((i) => i.tabId === tabId));
  }

  return { begin, granted, inspect, navigation, request, ready };
}
