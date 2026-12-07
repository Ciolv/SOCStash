// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { createCoordinator, instrumentationPort } from "./coordinator.js";

const coordinator = createCoordinator(browser);

function reconcile() {
  void coordinator.request({ type: "activation-list" }).catch(console.error);
}

browser.runtime.onMessage.addListener((message) => {
  if (
    message.type === "activation-list" ||
    message.type === "activation-begin" ||
    message.type === "activation-save" ||
    message.type === "activation-remove"
  )
    return coordinator.request(message);
});

browser.runtime.onConnect.addListener((port) => {
  if (port.name !== instrumentationPort) return;
  const { url, documentId } = port.sender ?? {};
  if (!url || !documentId) {
    port.disconnect();
    return;
  }
  const forget = coordinator.connect(url, documentId, () => {
    forget();
    port.disconnect();
  });
  port.onDisconnect.addListener(forget);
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
