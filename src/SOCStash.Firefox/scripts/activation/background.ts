// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { createRenameSessions, renamePort } from "../stashes/rename-session.js";
import { createStashRetention } from "../stashes/retention.js";
import { dispatch } from "../stashes/store.js";
import { createCoordinator, instrumentationPort } from "./coordinator.js";

const coordinator = createCoordinator(browser);
const retention = createStashRetention(
  browser.storage.local,
  dispatch,
  notifyStashes,
);
const renameSessions = createRenameSessions(
  (command) => retention.run(command),
  browser.storage.session,
);

function isSidebar(url: string | undefined) {
  return url === browser.runtime.getURL("index.html");
}

function notifyStashes() {
  void browser.runtime
    .sendMessage({ type: "stash-changed" })
    .catch(() => undefined);
}

function reconcile() {
  void coordinator.request({ type: "activation-list" }).catch(console.error);
}

browser.runtime.onMessage.addListener((message, sender) => {
  let reply: Promise<unknown> | undefined;
  if (
    message.type === "stash-append" ||
    message.type === "stash-append-detected"
  ) {
    reply = coordinator.capture(sender, async (authorize) => {
      if (!(await authorize()) || !sender.url)
        throw new Error("Capture is not authorized.");
      const command =
        message.type === "stash-append"
          ? {
              type: message.type,
              draft: { ...message.draft, sourceUrl: sender.url },
            }
          : {
              type: message.type,
              detectedDraft: {
                ...message.detectedDraft,
                sourceUrl: sender.url,
              },
            };
      const { status, stashNumber, stashName, initialized } =
        await retention.run(command, authorize);
      return { status, stashNumber, stashName, initialized };
    });
  } else if (message.type === "stash-retention") {
    if (isSidebar(sender.url)) reply = retention.save(message.minutes);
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
      reply = retention.run(message);
    }
  } else if (message.type === "take-rename-recovery") {
    if (isSidebar(sender.url))
      reply = renameSessions.takeRecovery(message.windowId);
  } else if (
    message.type === "activation-list" ||
    message.type === "activation-begin" ||
    message.type === "activation-save" ||
    message.type === "activation-remove"
  ) {
    reply = coordinator.request(message);
    if (
      isSidebar(sender.url) ||
      sender.url === browser.runtime.getURL("popup.html")
    ) {
      const activation = reply;
      reply = Promise.all([
        activation,
        retention.run({ type: "stash-sweep" }).catch(console.error),
      ]).then(([entries]) => entries);
    }
  }
  return reply;
});

browser.runtime.onConnect.addListener((port) => {
  if (port.name === renamePort) {
    if (isSidebar(port.sender?.url)) renameSessions.connect(port);
    else port.disconnect();
  } else if (port.name === instrumentationPort) {
    const { url, documentId, frameId, tab } = port.sender ?? {};
    if (!url || !documentId || frameId !== 0 || tab?.id === undefined) {
      port.disconnect();
    } else {
      const forget = coordinator.connect(
        url,
        documentId,
        () => {
          forget();
          try {
            port.postMessage({ type: "capture-stop" });
          } catch {
            // The document may have closed while its authorization was being reconciled.
          }
          port.disconnect();
        },
        () => {
          try {
            port.postMessage({ type: "capture-ready" });
          } catch {
            forget();
          }
        },
      );
      port.onDisconnect.addListener(forget);
    }
  }
});

browser.runtime.onStartup.addListener(() => {
  void coordinator
    .request({ type: "activation-list" }, true)
    .catch(console.error);
});
browser.runtime.onInstalled.addListener(reconcile);
browser.permissions.onAdded.addListener(reconcile);
browser.permissions.onRemoved.addListener(reconcile);
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "siteActivation" in changes) reconcile();
});
