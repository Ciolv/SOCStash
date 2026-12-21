// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { Offer } from "../stashes/shortcut.js";
import { activate } from "./controls.js";

export { list, remove, save, translate } from "./controls.js";

export function requestAccess(pattern: string) {
  return activate(pattern);
}

let currentOffer: Offer | undefined;
let shortcutRevision = 0;
let shortcutListener: ((message: { type: string }) => void) | undefined;

export async function readShortcutOffer() {
  if (typeof browser === "undefined" || !browser.windows) return null;
  const revision = ++shortcutRevision;
  const { id } = await browser.windows.getCurrent();
  if (id === undefined) return null;
  const offer = (await browser.runtime.sendMessage({
    type: "stash-shortcut-offer",
    windowId: id,
  })) as Offer | null;
  if (revision !== shortcutRevision) return null;
  currentOffer = offer ?? undefined;
  return offer;
}

export function activateShortcutOffer(id: string) {
  if (currentOffer?.id !== id || !currentOffer.pattern) return null;
  return activate(currentOffer.pattern);
}

export async function dismissShortcutOffer(offerId: string) {
  if (currentOffer?.id === offerId) currentOffer = undefined;
  const { id } = await browser.windows.getCurrent();
  if (id !== undefined)
    await browser.runtime.sendMessage({
      type: "stash-shortcut-dismiss",
      windowId: id,
      offerId,
    });
}

export async function shortcutUnavailable() {
  if (typeof browser === "undefined" || !browser.windows) return false;
  const { id } = await browser.windows.getCurrent();
  return id === undefined
    ? false
    : (await browser.runtime.sendMessage({
        type: "stash-shortcut-unavailable",
        windowId: id,
      })) === true;
}

export function observe(listener: {
  invokeMethodAsync(name: string): Promise<unknown>;
}) {
  if (typeof browser === "undefined") return;
  const refresh = () =>
    void listener.invokeMethodAsync("RefreshActivation").catch(() => undefined);
  shortcutListener = (message) => {
    if (message.type === "stash-shortcut-changed") {
      shortcutRevision++;
      currentOffer = undefined;
      void listener.invokeMethodAsync("RefreshShortcut").catch(() => undefined);
    } else if (message.type === "stash-shortcut-binding-changed") {
      void listener
        .invokeMethodAsync("RefreshShortcutBinding")
        .catch(() => undefined);
    }
  };
  browser.runtime.onMessage?.addListener(shortcutListener);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && "siteActivation" in changes) refresh();
  });
  browser.permissions.onAdded.addListener(refresh);
  browser.permissions.onRemoved.addListener(refresh);
}

export function unobserve() {
  if (!shortcutListener) return;
  browser.runtime.onMessage?.removeListener(shortcutListener);
  shortcutListener = undefined;
}

export async function importSites(input: HTMLInputElement) {
  const file = input.files?.[0];
  if (!file) return null;
  input.value = "";
  return browser.runtime.sendMessage({
    type: "sites-import",
    raw: await file.text(),
  });
}

export async function exportSites() {
  const raw = await browser.runtime.sendMessage({ type: "sites-export" });
  if (typeof raw !== "string") throw new Error("Missing site list.");
  const link = document.createElement("a");
  link.download = "socstash-sites.json";
  link.href = URL.createObjectURL(
    new Blob([raw], { type: "application/json" }),
  );
  try {
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
