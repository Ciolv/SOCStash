// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { fieldSuggestions } from "../capture/field-suggestions.js";
import { captureGroup, observeFields } from "../capture/insights.js";
import { settingsKey } from "../stashes/groups.js";
import { createToolbar } from "./toolbar.js";
import { resumeKey } from "../stashes/time-settings.js";
import { createPairSessions, pairPort } from "../stashes/pair-session.js";
import { createRenameSessions, renamePort } from "../stashes/rename-session.js";
import {
  createStashShortcut,
  shortcutEditorPort,
} from "../stashes/shortcut.js";
import { createStashRetention } from "../stashes/retention.js";
import { dispatch } from "../stashes/store.js";
import { createUrlSessions, urlEditorPort } from "../stashes/url-session.js";
import { sanitizeStashUrl } from "../stashes/url.js";
import { createUrlTabReader } from "../stashes/url-tab.js";
import { createCoordinator, instrumentationPort } from "./coordinator.js";
import { observeResume, resumePort } from "../stashes/resume.js";
import type { CapturePreference, Port } from "./firefox.js";
import {
  appearance,
  themeKey,
  toastPosition,
  toastPositionKey,
} from "./theme.js";

const coordinator = createCoordinator(browser, () => {
  void browser.runtime
    .sendMessage({ type: "activation-failed" })
    .catch(() => undefined);
  void coordinator.request({ type: "activation-list" }).catch(console.error);
});
const urlTabs = createUrlTabReader(browser.tabs, coordinator.hasSiteGrant);
const retention = createStashRetention(
  browser.storage.local,
  dispatch,
  notifyStashes,
);
const pairSessions = createPairSessions(
  (command) => retention.run(command),
  browser.storage.session,
);

const renameSessions = createRenameSessions(
  (command) => retention.run(command),
  browser.storage.session,
);

const urlSessions = createUrlSessions(
  (command) => retention.run(command),
  browser.storage.session,
);

const instruments = new Map<string, Set<Port>>();
const toolbar = createToolbar(browser, coordinator, instruments);
function capturePreference<T>(
  key: string,
  normalize: (value: unknown) => T,
  message: (value: T) => CapturePreference,
) {
  let current: T | undefined;
  function update(value: unknown) {
    const next = normalize(value);
    if (next === current) return;
    current = next;
    for (const ports of instruments.values()) {
      for (const port of ports) {
        try {
          port.postMessage(message(next));
        } catch {
          // A tab can close before its disconnect event arrives.
        }
      }
    }
  }

  // A live preference change takes precedence over a delayed startup read.
  void browser.storage.local.get(key).then(
    (data) => {
      if (current === undefined) update(data[key]);
    },
    () => {
      /* Keep the default until the next preference change. */
    },
  );
  return {
    read: () => current ?? normalize(undefined),
    changed(changes: Record<string, unknown>) {
      if (key in changes)
        update((changes[key] as { newValue?: unknown }).newValue);
    },
  };
}

const captureTheme = capturePreference(themeKey, appearance, (theme) => ({
  type: "capture-theme",
  theme,
}));
const capturePosition = capturePreference(
  toastPositionKey,
  toastPosition,
  (position) => ({ type: "capture-position", position }),
);

const resume = observeResume(browser, coordinator.hasCaptureGrant, retention);
const shortcut = createStashShortcut(
  browser,
  coordinator,
  retention,
  (documentId, text, outcome) => {
    for (const port of instruments.get(documentId) ?? []) {
      try {
        port.postMessage({ type: "page-feedback", text, outcome });
      } catch {
        // The authorized document can close before feedback arrives.
      }
    }
  },
);

browser.commands.onCommand.addListener((name, tab) => {
  void shortcut.invoke(name, tab);
});
browser.commands.onChanged.addListener(() => {
  void shortcut
    .checkRegistration(false)
    .then(() =>
      browser.runtime.sendMessage({ type: "stash-shortcut-binding-changed" }),
    )
    .catch(() => undefined);
});
browser.tabs.onActivated.addListener(({ windowId, tabId }) =>
  shortcut.switched(windowId, tabId),
);
function navigation(tabId: number) {
  shortcut.navigation(tabId);
  void toolbar.navigation(tabId).catch(console.error);
}
browser.tabs.onRemoved.addListener(navigation);
browser.webNavigation.onBeforeNavigate.addListener(({ tabId, frameId }) => {
  if (frameId === 0) navigation(tabId);
});

function isSidebar(url: string | undefined) {
  return url === browser.runtime.getURL("index.html");
}

function refreshFields(ports: Iterable<Port>) {
  for (const port of ports) {
    try {
      port.postMessage({ type: "refresh-fields" });
    } catch {
      // The authorized document has closed.
    }
  }
}

function notifyStashes() {
  for (const ports of instruments.values()) refreshFields(ports);
  resume.clearOffers();
  void browser.runtime
    .sendMessage({ type: "stash-changed" })
    .catch(() => undefined);
}

function reconcile() {
  void resume.refresh();
  void coordinator.request({ type: "activation-list" }).catch(console.error);
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "toolbar-inspect" || message.type === "toolbar-enable") {
    if (sender.url !== browser.runtime.getURL("popup.html")) return;
    if (message.type === "toolbar-enable")
      return toolbar.begin(message.pattern, message.tabId);
    return toolbar.inspect(message.pattern, message.tabId);
  }
  if (message.type === "sites-import" || message.type === "sites-export")
    return coordinator.transfer(message, isSidebar(sender.url));
  if (message.type === "field-suggestions")
    return fieldSuggestions(browser, coordinator, retention, sender, message);
  if (message.type === "observe-fields")
    return observeFields(browser, coordinator, retention, sender, message);
  if (message.type === "stash-insights")
    return isSidebar(sender.url) ? retention.run(message) : undefined;
  let reply: Promise<unknown> | undefined;
  if (
    message.type === "stash-append" ||
    message.type === "stash-append-detected"
  ) {
    const expected =
      message.type === "stash-append"
        ? message.draft?.sourceUrl
        : message.detectedDraft?.sourceUrl;
    reply = coordinator.capturePage(
      sender,
      expected,
      async (sourceUrl, authorize) => {
        const { status, stashNumber, stashName, initialized } =
          await retention.capture(async () => {
            const insight = await captureGroup(sourceUrl).catch(
              () => undefined,
            );
            const command =
              message.type === "stash-append"
                ? {
                    type: message.type,
                    insight,
                    draft: { ...message.draft, sourceUrl },
                  }
                : {
                    type: message.type,
                    insight,
                    detectedDraft: { ...message.detectedDraft, sourceUrl },
                  };
            return { command, authorize };
          });
        return { status, stashNumber, stashName, initialized };
      },
    );
  } else if (message.type === "stash-shortcut-offer" && isSidebar(sender.url)) {
    reply = Promise.resolve(shortcut.readOffer(message.windowId));
  } else if (
    message.type === "stash-shortcut-dismiss" &&
    isSidebar(sender.url)
  ) {
    shortcut.dismiss(message.windowId, message.offerId);
  } else if (
    message.type === "stash-shortcut-unavailable" &&
    isSidebar(sender.url)
  ) {
    reply = shortcut.checkRegistration(true);
  } else if (message.type === "stash-sweep") {
    if (sender.url === browser.runtime.getURL("popup.html"))
      reply = retention.run({ type: "stash-sweep" }).then(() => undefined);
  } else if (message.type === "stash-retention") {
    if (isSidebar(sender.url)) reply = retention.save(message.minutes);
  } else if (message.type === "take-url-recovery") {
    if (isSidebar(sender.url))
      reply = urlSessions.takeRecovery(message.windowId);
  } else if (message.type === "stash-url-observe") {
    if (isSidebar(sender.url)) reply = urlTabs.observe(message.windowId);
  } else if (message.type === "stash-url-create") {
    if (isSidebar(sender.url)) {
      reply = (async () => {
        let removedCredentials = false;
        const result = await retention.run(async () => {
          const current = await urlTabs.recheck(message.observation);
          removedCredentials =
            current !== null &&
            (current.removedCredentials ||
              message.observation?.removedCredentials === true);
          return {
            type: "stash-create",
            creationUrl: current?.url,
            tabTitle: current?.tabTitle,
          };
        });
        return { ...result, removedCredentials };
      })();
    }
  } else if (message.type === "stash-url-set-tab") {
    if (isSidebar(sender.url)) {
      reply = (async () => {
        let available = false;
        let removedCredentials = false;
        const result = await retention.run(async () => {
          const current = await urlTabs.recheck(message.observation);
          if (!current) return { type: "stash-peek" };
          available = true;
          removedCredentials =
            current.removedCredentials ||
            message.observation.removedCredentials;
          return {
            type: "stash-url-edit",
            id: message.id,
            urlEdit: { ...message.urlEdit, url: current.url },
          };
        });
        return available
          ? { ...result, removedCredentials }
          : { status: "Unavailable" };
      })();
    }
  } else if (
    message.type === "stash-note" ||
    message.type === "stash-bookmarks"
  ) {
    if (isSidebar(sender.url)) reply = retention.run(message);
  } else if (message.type === "stash-url-edit") {
    if (isSidebar(sender.url) && message.urlEdit.url === null)
      reply = retention.run(message);
  } else if (message.type === "stash-url-read") {
    if (isSidebar(sender.url))
      reply = retention.run(message).then((result) => result.creationUrl);
  } else if (message.type === "alert-source-open") {
    if (isSidebar(sender.url)) {
      reply = (async () => {
        const source = sanitizeStashUrl(message.url);
        if (
          !source ||
          source.removedCredentials ||
          !(await coordinator.hasCaptureGrant(source.url))
        )
          return false;
        return resume.open({
          windowId: message.windowId,
          active: true,
          url: source.url,
        });
      })();
    }
  } else if (message.type === "stash-url-open") {
    if (isSidebar(sender.url)) {
      reply = (async () => {
        const { creationUrl } = await retention.run({
          type: "stash-url-read",
          id: message.id,
          creationUrl: message.url,
        });
        if (!creationUrl) return false;
        return resume.open({
          windowId: message.windowId,
          active: true,
          url: creationUrl,
        });
      })();
    }
  } else if (
    message.type === "stash-delete-whole" ||
    message.type === "stash-section" ||
    message.type === "stash-language"
  ) {
    if (isSidebar(sender.url)) reply = retention.run(message);
  } else if (
    message.type === "stash-read" ||
    message.type === "stash-create" ||
    message.type === "stash-select" ||
    message.type === "stash-pin" ||
    message.type === "stash-edit" ||
    message.type === "stash-delete-duplicate" ||
    message.type === "stash-delete" ||
    message.type === "stash-restore" ||
    message.type === "stash-clear"
  ) {
    if (sender.url?.startsWith(browser.runtime.getURL("/"))) {
      const passiveRead =
        message.type === "stash-read" &&
        message.windowId !== undefined &&
        shortcut.isShortcutWindow(message.windowId);
      reply = retention.run(passiveRead ? { type: "stash-peek" } : message);
    }
  } else if (message.type === "take-pair-recovery") {
    if (isSidebar(sender.url))
      reply = pairSessions.takeRecovery(message.windowId);
  } else if (message.type === "take-rename-recovery") {
    if (isSidebar(sender.url))
      reply = renameSessions.takeRecovery(message.windowId);
  } else if (
    message.type === "activation-list" ||
    message.type === "activation-begin" ||
    message.type === "activation-cancel" ||
    message.type === "activation-save" ||
    message.type === "activation-remove"
  ) {
    if (
      isSidebar(sender.url) ||
      sender.url === browser.runtime.getURL("popup.html")
    ) {
      const activation = toolbar.request(message);
      reply = Promise.all([
        activation,
        retention.run({ type: "stash-sweep" }).catch(console.error),
      ]).then(([entries]) => entries);
    }
  }
  return reply;
});

browser.runtime.onConnect.addListener((port) => {
  if (port.name.startsWith(resumePort)) {
    const windowId = Number(port.name.slice(resumePort.length));
    if (
      isSidebar(port.sender?.url) &&
      Number.isSafeInteger(windowId) &&
      windowId > 0
    )
      resume.connect(port, windowId);
    else port.disconnect();
  } else if (port.name === shortcutEditorPort) {
    if (isSidebar(port.sender?.url)) shortcut.connectEditor(port);
    else port.disconnect();
  } else if (port.name === pairPort) {
    if (isSidebar(port.sender?.url)) pairSessions.connect(port);
    else port.disconnect();
  } else if (port.name === renamePort) {
    if (isSidebar(port.sender?.url)) renameSessions.connect(port);
    else port.disconnect();
  } else if (port.name === urlEditorPort) {
    if (isSidebar(port.sender?.url)) urlSessions.connect(port);
    else port.disconnect();
  } else if (port.name === instrumentationPort) {
    const { url, documentId, frameId, tab } = port.sender ?? {};
    if (!url || !documentId || frameId !== 0 || tab?.id === undefined) {
      port.disconnect();
    } else {
      const current = instruments.get(documentId) ?? new Set();
      instruments.set(documentId, current);
      const forget = coordinator.connect(
        url,
        documentId,
        () => {
          forget();
          current.delete(port);
          try {
            port.postMessage({ type: "capture-stop" });
          } catch {
            // The document may have closed while its authorization was being reconciled.
          }
          port.disconnect();
        },
        (allowedUrl) => {
          try {
            if (allowedUrl) current.add(port);
            else current.delete(port);
            port.postMessage(
              allowedUrl
                ? {
                    type: "capture-ready",
                    url: allowedUrl,
                    theme: captureTheme.read(),
                    position: capturePosition.read(),
                  }
                : { type: "capture-idle" },
            );
            if (allowedUrl) {
              toolbar.ready(documentId, port);
              refreshFields([port]);
            }
          } catch {
            forget();
          }
        },
        tab.id,
      );
      const tabId = tab.id;
      port.onMessage.addListener((message) => {
        if (message.type === "capture-check") void coordinator.navigate(tabId);
      });
      port.onDisconnect.addListener(() => {
        forget();
        current.delete(port);
        if (!current.size && instruments.get(documentId) === current)
          instruments.delete(documentId);
      });
    }
  }
});

browser.webNavigation.onHistoryStateUpdated?.addListener(
  ({ frameId, tabId }) => {
    if (frameId === 0) void coordinator.navigate(tabId);
  },
);

function restoreActivation() {
  void coordinator
    .request({ type: "activation-list" }, true)
    .catch(console.error);
}
browser.runtime.onStartup.addListener(restoreActivation);
browser.runtime.onInstalled.addListener(restoreActivation);
browser.permissions.onAdded.addListener((added) => {
  for (const scope of added?.origins ?? [])
    void toolbar.granted(scope).catch(console.error);
  restoreActivation();
});
browser.permissions.onRemoved.addListener(reconcile);
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local") {
    if ("statisticsSnapshot" in changes && !("templateLibrary" in changes))
      notifyStashes();
    if (settingsKey in changes)
      for (const ports of instruments.values()) refreshFields(ports);
    captureTheme.changed(changes);
    capturePosition.changed(changes);
  }
  if (area === "local" && resumeKey in changes) void resume.refresh();
  if (area === "local" && "templateLibrary" in changes) {
    restoreActivation();
    void retention
      .run({ type: "stash-sweep" })
      .then((result) => {
        if (!result.changed) notifyStashes();
      })
      .catch(console.error);
    return;
  }
  if (area === "local" && "siteActivation" in changes) reconcile();
});
