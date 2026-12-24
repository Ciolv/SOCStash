// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { Offer } from "../stashes/shortcut.js";
import { themeKey, toastPositionKey } from "./theme.js";
export {
  theme,
  saveTheme,
  readToastPosition,
  saveToastPosition,
} from "./theme.js";
import { resumePort, type ResumeMessage } from "../stashes/resume.js";
import type { Port } from "./firefox.js";
import { activate } from "./controls.js";

export { needsQueryHint } from "./plan.js";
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

type Sidebar = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};
let resume: Port | undefined;

async function watchResume(listener: Sidebar) {
  const subscription = shortcutListener;
  if (!browser.windows?.getCurrent || !browser.runtime.connect) return;
  const { id } = await browser.windows.getCurrent();
  if (id === undefined) return;
  const update = (
    token?: string,
    label?: string,
    count?: number,
    activity?: string,
  ) =>
    void listener
      .invokeMethodAsync(
        "ShowResume",
        token ?? null,
        label ?? "",
        count ?? 0,
        activity ?? "",
      )
      .catch(() => undefined);

  function connect() {
    if (!subscription || subscription !== shortcutListener) return;
    const port = browser.runtime.connect({ name: resumePort + id });
    resume = port;
    const started = Date.now();
    let received = false;
    port.onMessage.addListener((message) => {
      if (resume !== port) return;
      received = true;
      if (message.type === "resume-banner") {
        update(
          message.token,
          message.label,
          message.count,
          new Date(message.activity).toLocaleString(undefined, {
            dateStyle: "short",
            timeStyle: "short",
          }),
        );
      } else if (message.type === "resume-hide") update();
    });
    port.onDisconnect.addListener(() => {
      if (resume !== port) return;
      resume = undefined;
      update();
      // A suspended Firefox event page can disconnect a long-lived sidebar.
      // Avoid spinning when the background rejects the connection immediately.
      if (received || Date.now() - started > 1000) connect();
    });
  }
  connect();
}

export function answerResume(
  token: string,
  action: Extract<ResumeMessage, { type: "resume-answer" }>["action"],
) {
  resume?.postMessage({ type: "resume-answer", token, action });
}

export function observe(listener: Sidebar) {
  if (typeof browser === "undefined") return;
  const refresh = () =>
    void listener.invokeMethodAsync("RefreshActivation").catch(() => undefined);
  shortcutListener = (message) => {
    if (message.type === "activation-failed") refresh();
    else if (message.type === "stash-shortcut-changed") {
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
  void watchResume(listener).catch(() => undefined);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && "siteActivation" in changes) refresh();
    if (
      area === "local" &&
      (themeKey in changes || toastPositionKey in changes)
    )
      void listener
        .invokeMethodAsync("RestoreAppearanceAsync")
        .catch(() => undefined);
  });
  browser.permissions.onAdded.addListener(refresh);
  browser.permissions.onRemoved.addListener(refresh);
}

export function unobserve() {
  if (!shortcutListener) return;
  browser.runtime.onMessage?.removeListener(shortcutListener);
  shortcutListener = undefined;
  resume?.disconnect();
  resume = undefined;
}

let pendingImport: { raw: string; confirmed: string } | undefined;

export function cancelSites() {
  pendingImport = undefined;
}

async function requestImport(raw: string, confirmed?: string) {
  const result = await browser.runtime.sendMessage({
    type: "sites-import",
    raw,
    ...(confirmed ? { confirmed } : {}),
  });
  pendingImport =
    "preview" in result
      ? { raw, confirmed: JSON.stringify(result.preview) }
      : undefined;
  return result;
}

export async function importSites(input: HTMLInputElement) {
  cancelSites();
  const file = input.files?.[0];
  if (!file) return null;
  input.value = "";
  return requestImport(await file.text());
}

export function confirmSites() {
  if (!pendingImport) throw new Error("Missing site review");
  return requestImport(pendingImport.raw, pendingImport.confirmed);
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
