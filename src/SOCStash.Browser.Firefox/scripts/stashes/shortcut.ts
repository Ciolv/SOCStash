// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { createOperationQueue } from "../operation-queue.js";
import type {
  FeedbackOutcome,
  FirefoxApi,
  Port,
  Tab,
} from "../activation/firefox.js";
import {
  hostScope,
  matchesDocument,
  patternForUrl,
} from "../activation/plan.js";
import type { createCoordinator } from "../activation/coordinator.js";
import type { createStashRetention } from "./retention.js";
import { sanitizeStashUrl } from "./url.js";
import { stableTitle } from "./url-tab.js";

export const shortcutName = "stash-new";
export const shortcutEditorPort = "stash-shortcut-editor";

export type ShortcutMessage =
  | { type: "stash-shortcut-changed" | "stash-shortcut-binding-changed" }
  | {
      type: "stash-shortcut-offer" | "stash-shortcut-unavailable";
      windowId: number;
    }
  | { type: "stash-shortcut-dismiss"; windowId: number; offerId: string };

export type ShortcutPortMessage =
  | { type: "shortcut-editor-state"; editing: boolean }
  | { type: "shortcut-editor-finish"; requestId: string }
  | { type: "shortcut-editor-result"; requestId: string; resolved: boolean };

export type Offer = { id: string; pattern?: string; restore?: boolean };
type Invocation = {
  tabId: number;
  windowId: number;
  url?: string;
  invalidated: boolean;
  offer?: Offer;
  observed: Promise<Tab | undefined>;
};
type ActivePage = Invocation & { url: string; documentId: string };

export function createStashShortcut(
  api: FirefoxApi,
  coordinator: Pick<
    ReturnType<typeof createCoordinator>,
    "request" | "hasCaptureGrant" | "capture"
  >,
  retention: ReturnType<typeof createStashRetention>,
  feedback: (
    documentId: string,
    text: string,
    outcome: FeedbackOutcome,
  ) => void,
) {
  const activeInvocations = new Map<number, Invocation>();
  const pending = new Set<Invocation>();
  const editors = createEditorSessions();
  const enqueue = createOperationQueue();
  const enqueueRegistration = createOperationQueue();

  function notifyOffer() {
    void api.runtime
      .sendMessage({ type: "stash-shortcut-changed" })
      .catch(() => undefined);
  }

  function invalidate(invocation: Invocation) {
    invocation.invalidated = true;
    if (activeInvocations.get(invocation.windowId) === invocation) {
      activeInvocations.delete(invocation.windowId);
      notifyOffer();
    }
  }

  function navigation(tabId: number) {
    for (const invocation of new Set([
      ...pending,
      ...activeInvocations.values(),
    ]))
      if (invocation.tabId === tabId) invalidate(invocation);
  }

  function switched(windowId: number, tabId: number) {
    for (const invocation of new Set([
      ...pending,
      ...activeInvocations.values(),
    ]))
      if (invocation.windowId === windowId && invocation.tabId !== tabId)
        invalidate(invocation);
  }

  async function currentFrame(invocation: Invocation) {
    if (invocation.invalidated) return null;
    const [frame, [tab]] = await Promise.all([
      api.webNavigation
        .getFrame({ tabId: invocation.tabId, frameId: 0 })
        .catch(() => null),
      api.tabs.query({ active: true, windowId: invocation.windowId }),
    ]);
    if (
      tab?.id !== invocation.tabId ||
      (tab.windowId !== undefined && tab.windowId !== invocation.windowId) ||
      (tab.url !== undefined && tab.url !== invocation.url)
    ) {
      invalidate(invocation);
      return null;
    }
    return invocation.invalidated || !frame || frame.url !== invocation.url
      ? null
      : { ...frame, tab };
  }

  async function authorizedTab(page: ActivePage) {
    if (!(await coordinator.hasCaptureGrant(page.url))) return null;
    const frame = await currentFrame(page);
    return frame?.documentId === page.documentId ? frame.tab : null;
  }

  async function showInactive(invocation: Invocation, frameUrl?: string) {
    if (
      invocation.invalidated ||
      activeInvocations.get(invocation.windowId) !== invocation
    )
      return;
    const pattern = patternForUrl(frameUrl);
    const offer: Offer = { id: crypto.randomUUID() };
    if (pattern && frameUrl && hostScope(pattern)) {
      const entries = await coordinator.request({ type: "activation-list" });
      const matching = entries.find(
        (entry) =>
          matchesDocument(entry.pattern, frameUrl) &&
          ["denied", "revoked"].includes(entry.status),
      );
      offer.pattern = matching?.pattern ?? pattern;
      offer.restore = matching !== undefined;
    }
    if (
      invocation.invalidated ||
      activeInvocations.get(invocation.windowId) !== invocation
    )
      return;
    invocation.offer = offer;
    notifyOffer();
  }

  async function handle(
    invocation: Invocation,
    finishEditors: () => Promise<boolean>,
  ) {
    const frame = await currentFrame(invocation);
    if (!frame || !patternForUrl(frame.url)) {
      await showInactive(invocation);
      return;
    }
    const page = Object.assign(invocation, {
      url: frame.url,
      documentId: frame.documentId,
    });
    if (!(await authorizedTab(page))) {
      if ((await currentFrame(invocation))?.documentId === page.documentId)
        await showInactive(invocation, page.url);
      return;
    }

    let text: string;
    let outcome: FeedbackOutcome;
    try {
      if (!(await finishEditors())) {
        outcome = "notice";
        text = api.i18n.getMessage("editFinishFirst");
      } else {
        const observed = await invocation.observed;
        const normalized =
          observed?.id === page.tabId && observed.url === page.url
            ? sanitizeStashUrl(observed.url)
            : null;
        const command = {
          type: "stash-create" as const,
          creationUrl: normalized?.url,
          tabTitle: undefined as string | undefined,
        };
        const { stashNumber, stashName, status } = await coordinator.capture(
          {
            url: page.url,
            documentId: page.documentId,
            tab: { id: page.tabId },
            frameId: 0,
          },
          () =>
            retention.run(command, async () => {
              const current = await authorizedTab(page);
              if (!current) return false;
              // Bind the title during the final check, after editor saves and queued commands.
              if (normalized && observed)
                command.tabTitle = stableTitle(observed, current);
              return true;
            }),
        );
        const label =
          stashName ??
          api.i18n.getMessage("stashLabel").replace("{0}", String(stashNumber));
        const key = status === "Reused" ? "stashUrlReused" : "stashCreated";
        text = api.i18n.getMessage(key).replace("{0}", () => label);
        outcome =
          !normalized || normalized.removedCredentials ? "notice" : "success";
        if (!normalized)
          text += " " + api.i18n.getMessage("stashUrlNotRecorded");
        else if (normalized.removedCredentials)
          text += " " + api.i18n.getMessage("stashUrlCredentials");
      }
    } catch {
      outcome = "error";
      text = api.i18n.getMessage("stashFailed");
    }

    if (await authorizedTab(page)) feedback(page.documentId, text, outcome);
  }

  function invoke(name: string, tab: Tab) {
    if (name !== shortcutName) return;
    const opening = api.sidebarAction.open();
    const { id, windowId, url } = tab;
    if (id === undefined || windowId === undefined) {
      void opening.catch(console.error);
      return;
    }
    const invocation: Invocation = {
      tabId: id,
      windowId,
      url,
      invalidated: false,
      observed: api.tabs
        .query({ active: true, windowId })
        .then(([active]) => active)
        .catch(() => undefined),
    };
    const finishEditors = editors.prepare();
    activeInvocations.set(windowId, invocation);
    pending.add(invocation);
    notifyOffer();
    const result = enqueue(async () => {
      try {
        await opening;
        await handle(invocation, finishEditors);
      } finally {
        pending.delete(invocation);
      }
    });
    void opening.catch(() => undefined);
    void result.catch(console.error);
    return result;
  }

  function readOffer(windowId: number) {
    return activeInvocations.get(windowId)?.offer ?? null;
  }

  function dismiss(windowId: number, id: string) {
    const invocation = activeInvocations.get(windowId);
    if (invocation?.offer?.id === id) invocation.offer = undefined;
  }

  function checkRegistration(presentNotice: boolean) {
    const key = "stashShortcutUnavailableReported";
    return enqueueRegistration(async () => {
      const commands = await api.commands.getAll();
      const available = commands.some(
        (item) => item.name === shortcutName && item.shortcut,
      );
      const reported = (await api.storage.local.get(key))[key] === true;
      if (available && reported) await api.storage.local.set({ [key]: false });
      if (available || reported || !presentNotice) return false;
      await api.storage.local.set({ [key]: true });
      return true;
    });
  }

  return {
    invoke,
    navigation,
    switched,
    readOffer,
    dismiss,
    checkRegistration,
    connectEditor: editors.connect,
    isShortcutWindow: (windowId: number) => activeInvocations.has(windowId),
  };
}

function createEditorSessions() {
  const sessions = new Set<{ finish(): Promise<boolean> }>();
  function connect(port: Port) {
    let alive = true;
    let editing = false;
    let reply: { id: string; settle: (resolved: boolean) => void } | undefined;

    function finish() {
      if (!alive) return Promise.resolve(!editing);
      const id = crypto.randomUUID();
      return new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => reply?.settle(false), 5000);
        reply = {
          id,
          settle: (resolved) => {
            clearTimeout(timeout);
            reply = undefined;
            resolve(resolved);
          },
        };
        try {
          port.postMessage({ type: "shortcut-editor-finish", requestId: id });
        } catch {
          reply.settle(false);
        }
      });
    }

    const session = { finish };
    sessions.add(session);
    port.onMessage.addListener((message) => {
      if (message.type === "shortcut-editor-state") editing = message.editing;
      if (
        message.type === "shortcut-editor-result" &&
        message.requestId === reply?.id
      )
        reply.settle(message.resolved);
    });
    port.onDisconnect.addListener(() => {
      alive = false;
      sessions.delete(session);
      reply?.settle(false);
    });
  }

  function prepare() {
    const starting = [...sessions];
    return async () => {
      for (const session of new Set([...starting, ...sessions]))
        if (!(await session.finish())) return false;
      return true;
    };
  }

  return { connect, prepare };
}
