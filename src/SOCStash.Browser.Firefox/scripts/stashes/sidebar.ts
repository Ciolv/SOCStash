// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export {
  readStatistics,
  statisticsSnapshot,
  replaceStatistics,
  exportStatistics,
} from "./statistics.js";
export {
  reviewSettings,
  importSettings,
  decidePool,
} from "./language-transfer.js";
export { changeLanguage, changePool } from "./language-settings.js";
import { setRegistry } from "./language-settings.js";
import { projectGroups } from "./group-follow.js";
import { observeGroups, type State } from "./groups.js";
export {
  changeGroup,
  suggestions,
  downloadGroups,
  focusGroup,
} from "./groups.js";
export { translate } from "../activation/controls.js";
import { pairPort } from "./pair-session.js";
import { observeEvidence } from "./evidence.js";
import { confirmationSync } from "../confirmation.js";
import { observeFieldActions, positionActions } from "./field-actions.js";
import type { Port } from "../activation/firefox.js";
import { renamePort, type RenameMessage } from "./rename-session.js";
import { shortcutEditorPort } from "./shortcut.js";
import type {
  CapturedPair,
  StashDeletion,
  StashRequest,
  UrlEdit,
} from "./store.js";
import { urlEditorPort, type UrlEditOutcome } from "./url-session.js";
import { sanitizeStashUrl } from "./url.js";
import type { UrlTab } from "./url-tab.js";

type EditDraft = Extract<
  StashRequest,
  { type: "stash-edit" | "stash-delete-duplicate" }
>["edit"];

type Subscriber = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};

let refresh: ((message: { type: string }) => void) | undefined;
let pointerAction: Element | null = null;
const pointerInterrupts = (target: EventTarget | null) =>
  pointerAction !== null &&
  (!(target instanceof Element) || pointerAction.contains(target));
let copyEvents: AbortController | undefined;
let shortcutEditor: Port | undefined;
let editorObserver: MutationObserver | undefined;
let editorBlur: Promise<unknown> | undefined;
const pointerCopyDelay = 500;

export function observe(listener: Subscriber, ids: string[] = []) {
  setRegistry(ids);
  unobserve();
  copyEvents = new AbortController();
  const mac = navigator.platform.startsWith("Mac");
  document.addEventListener(
    "keydown",
    (event) => {
      const row = event.target;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== "c" ||
        event.ctrlKey !== !mac ||
        event.metaKey !== mac ||
        !(row instanceof HTMLElement) ||
        row !== document.activeElement ||
        !row.dataset.copyStash ||
        !row.dataset.copySequence ||
        document.getSelection()?.isCollapsed === false
      )
        return;

      event.preventDefault();
      if (!event.repeat) {
        void listener
          .invokeMethodAsync(
            "CopyPair",
            row.dataset.copyStash,
            Number(row.dataset.copySequence),
          )
          .catch(() => undefined);
      }
    },
    { signal: copyEvents.signal },
  );
  observePairClicks(listener, copyEvents.signal);
  observeEvidence(listener, copyEvents.signal);
  observeStashDisclosures(listener, copyEvents.signal);
  const options = { signal: copyEvents.signal, capture: true };
  document.addEventListener(
    "pointerdown",
    (event) => {
      const { target } = event;
      pointerAction =
        target instanceof Element
          ? target.closest("[data-edit-interruption]")
          : null;
      if (
        target instanceof Element &&
        target.closest("[data-edit-label]") &&
        document.activeElement?.matches(".rename-stash-input, .edit-field")
      )
        event.preventDefault();
    },
    options,
  );
  document.addEventListener(
    "pointerup",
    () => {
      pointerAction = null;
    },
    options,
  );
  document.addEventListener(
    "pointercancel",
    () => {
      pointerAction = null;
    },
    options,
  );
  const refreshView = () => {
    void listener.invokeMethodAsync("RefreshStashes").catch(() => undefined);
  };
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) refreshView();
    },
    options,
  );
  globalThis.addEventListener("focus", refreshView, {
    signal: copyEvents.signal,
  });
  if (typeof browser !== "undefined") {
    observeGroups(refreshView, copyEvents.signal);
    observeUrlAvailability(listener, copyEvents.signal);
    refresh = (message) => {
      if (message.type === "stash-changed") refreshView();
    };
    browser.runtime.onMessage.addListener(refresh);
    if (browser.commands) connectShortcutEditor(listener, copyEvents.signal);
  }

  return mac ? "Delete Meta+C" : "Delete Control+C";
}

export function unobserve() {
  urlConnection?.close();
  urlConnection = undefined;
  copyEvents?.abort();
  editorObserver?.disconnect();
  editorObserver = undefined;
  shortcutEditor?.disconnect();
  shortcutEditor = undefined;
  copyEvents = undefined;
  pointerAction = null;
  if (refresh) {
    browser.runtime.onMessage.removeListener(refresh);
    refresh = undefined;
  }
}

function connectShortcutEditor(listener: Subscriber, signal: AbortSignal) {
  function connect() {
    if (signal.aborted) return;
    const port = browser.runtime.connect({ name: shortcutEditorPort });
    shortcutEditor = port;
    let editing: boolean | undefined;
    function report() {
      const current = Boolean(
        document.querySelector(
          ".edit-field, .rename-stash-input, .stash-url-input",
        ),
      );
      if (current === editing || signal.aborted) return;
      editing = current;
      port.postMessage({ type: "shortcut-editor-state", editing: current });
    }
    editorObserver = new MutationObserver(report);
    editorObserver.observe(document.body, { childList: true, subtree: true });
    report();
    port.onMessage.addListener((message) => {
      if (message.type !== "shortcut-editor-finish") return;
      void (async () => {
        let resolved = false;
        try {
          await editorBlur;
          resolved =
            (await listener.invokeMethodAsync("FinishShortcutEdit")) === true;
        } finally {
          port.postMessage({
            type: "shortcut-editor-result",
            requestId: message.requestId,
            resolved,
          });
        }
      })().catch(() => undefined);
    });
    port.onDisconnect.addListener(() => {
      editorObserver?.disconnect();
      if (!signal.aborted) setTimeout(connect, 100);
    });
  }

  connect();
}

function resolveBlur(listener: Subscriber, method: string) {
  const operation = listener.invokeMethodAsync(method).catch(() => undefined);
  editorBlur = operation;
  void operation.then(() => {
    if (editorBlur === operation) editorBlur = undefined;
  });
}

function observeStashDisclosures(listener: Subscriber, signal: AbortSignal) {
  // A fixed menu can extend past the scrolling group without enlarging it.
  function positionMenu() {
    const menu = document.querySelector<HTMLElement>(
      ".stash-menu:not([hidden]), .section-menu:popover-open",
    );
    const trigger = menu?.previousElementSibling;
    if (menu && trigger instanceof HTMLElement) positionActions(trigger, menu);
  }
  const syncConfirmation = confirmationSync(signal);
  const changes = new MutationObserver(() => {
    syncConfirmation();
    positionMenu();
  });
  syncConfirmation();
  changes.observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ["hidden", "data-view"],
  });
  signal.addEventListener("abort", () => changes.disconnect());
  window.addEventListener("resize", positionMenu, { signal });
  document.addEventListener("scroll", positionMenu, { signal, capture: true });

  function dismiss(event: Event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest(".stash-tools, .confirmation-dialog, #section-dialog"))
      return;
    const menu = document.querySelector(
      '.stash-menu-toggle[aria-expanded="true"]',
    );
    const outside =
      event.type === "click" &&
      !target.closest(".stash-header, #stash-navigation, #pair-actions") &&
      document.querySelector('#stash-switcher[aria-expanded="true"]') !== null;
    if (menu || outside)
      void listener
        .invokeMethodAsync("DismissStashControls", outside)
        .catch(() => undefined);
  }
  document.addEventListener("click", dismiss, { signal, capture: true });
  document.addEventListener("focusin", dismiss, { signal });
}

function observePairClicks(listener: Subscriber, signal: AbortSignal) {
  const pending = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  function cancelPendingCopies() {
    for (const timer of pending.values()) clearTimeout(timer);
    pending.clear();
  }
  observeFieldActions(listener, signal, cancelPendingCopies);

  document.addEventListener(
    "pointerdown",
    ({ target, button }) => {
      if (button !== 0 || !(target instanceof HTMLElement)) return;
      const timer = pending.get(target);
      if (timer === undefined) return;
      clearTimeout(timer);
      pending.delete(target);
    },
    { signal },
  );
  document.addEventListener(
    "click",
    ({ target: field, detail, button, defaultPrevented }) => {
      if (defaultPrevented || button !== 0 || !(field instanceof HTMLElement))
        return;

      const bulkStash = field.closest<HTMLButtonElement>(
        "button[data-copy-all-stash]:enabled",
      )?.dataset.copyAllStash;
      if (bulkStash) {
        cancelPendingCopies();
        void listener
          .invokeMethodAsync("CopyAllPairs", bulkStash)
          .catch(() => undefined);
        return;
      }

      if (
        detail !== 1 ||
        !field.matches("[data-copy-field]") ||
        document.getSelection()?.isCollapsed === false
      )
        return;

      const row = field.closest<HTMLElement>("[data-copy-stash]");
      const key = row?.querySelector('[data-copy-field="key"]');
      const value = row?.querySelector('[data-copy-field="value"]');
      if (!row || !key || !value) return;
      const { copyStash, copySequence } = row.dataset;
      const displayedKey = key.textContent;
      const displayedValue = value.textContent;

      clearTimeout(pending.get(field));
      pending.set(
        field,
        setTimeout(() => {
          pending.delete(field);
          if (
            !key.isConnected ||
            !value.isConnected ||
            key.closest('[hidden], .activation:not([data-view="workspace"])') ||
            key.textContent !== displayedKey ||
            value.textContent !== displayedValue ||
            document.getSelection()?.isCollapsed === false
          )
            return;
          void listener
            .invokeMethodAsync(
              "CopyClickedPair",
              copyStash,
              Number(copySequence),
              displayedKey,
              displayedValue,
              field.dataset.copyField,
            )
            .catch(() => undefined);
        }, pointerCopyDelay),
      );
    },
    { signal },
  );
  signal.addEventListener("abort", cancelPendingCopies, { once: true });
}

export function writePairText(text: string) {
  return navigator.clipboard.writeText(text);
}

const preparedEditors = new WeakSet<Element>();

let pairWindow: number | undefined;
let mirror: Port | undefined;
let submitting:
  | { resolve: (value: unknown) => void; reject: (error: Error) => void }
  | undefined;

export async function takePairRecovery() {
  if (
    typeof browser === "undefined" ||
    !browser.windows ||
    !browser.runtime.connect
  )
    return null;
  pairWindow = (await browser.windows.getCurrent()).id;
  return pairWindow === undefined
    ? null
    : ((await browser.runtime.sendMessage({
        type: "take-pair-recovery",
        windowId: pairWindow,
      })) ?? null);
}

function pairConnection() {
  if (mirror) return mirror;
  const port = browser.runtime.connect({ name: pairPort });
  mirror = port;
  port.onMessage.addListener((message) => {
    if (message.type !== "pair-result") return;
    submitting?.resolve(message.result);
    if (message.result.status === "Saved") {
      mirror = undefined;
      port.disconnect();
    }
    submitting = undefined;
  });
  port.onDisconnect.addListener(() => {
    if (mirror !== port) return;
    mirror = undefined;
    submitting?.reject(new Error("Pair editor disconnected."));
    submitting = undefined;
  });
  return port;
}

export function forgetPair() {
  const port = mirror;
  if (!port) return;
  mirror = undefined;
  port.postMessage({ type: "pair-cancel" });
}

export function prepareEditor(
  listener: Subscriber,
  id: string,
  original: Pick<EditDraft, "seq" | "expectedKey" | "expectedValue">,
  key: boolean,
) {
  const editor = document.querySelector<HTMLElement & { value: string }>(
    ".edit-field",
  );
  if (!editor || preparedEditors.has(editor)) return;
  preparedEditors.add(editor);
  editor.addEventListener("input", () => {
    if (pairWindow === undefined) return;
    pairConnection().postMessage({
      type: "pair-input",
      windowId: pairWindow,
      id,
      edit: {
        ...original,
        key: key ? editor.value : original.expectedKey,
        value: key ? original.expectedValue : editor.value,
      },
    });
  });
  editor.addEventListener("keydown", (event) => {
    if (
      event.key === "Enter" ||
      (event.key === "Tab" && !editor.closest(".detached-edit"))
    )
      event.preventDefault();
  });
  editor.addEventListener("blur", (event) => {
    if (
      event.relatedTarget instanceof Element &&
      event.relatedTarget.closest("[data-edit-interruption]")
    )
      return;
    setTimeout(() => {
      if (
        !editor.isConnected ||
        editor
          .closest(".detached-edit, .pair-editor")
          ?.contains(document.activeElement)
      )
        return;
      resolveBlur(listener, "EditorBlurred");
    }, 0);
  });
  editor.focus();
}

export function focusStashControl(id: string) {
  const control = document.getElementById(id);
  if (!control) return;
  if (control.getClientRects().length) control.focus();
  else {
    const trigger = control
      .closest(".stash-tools")
      ?.querySelector<HTMLElement>(".stash-menu-toggle");
    (trigger ?? document.getElementById("stash-switcher"))?.focus();
  }
}

export function focusAfterStashRemoval(ids: string[]) {
  const focused =
    document.activeElement?.closest<HTMLElement>("[data-stash-owner]");
  if (focused?.dataset.stashOwner && ids.includes(focused.dataset.stashOwner)) {
    const target =
      document.querySelector<HTMLElement>("#stash-new:not(:disabled)") ??
      document.getElementById("stash-heading");
    target?.focus();
  }
  if (renameConnection && ids.includes(renameConnection.stashId))
    void cancelRename().catch(() => undefined);
}

export async function read() {
  if (typeof browser === "undefined") return null;
  const windowId = (await browser.windows?.getCurrent())?.id;
  const reply = (await browser.runtime.sendMessage({
    type: "stash-read",
    windowId,
  })) as { state: State } | null;
  if (!reply?.state || !browser.storage?.local) return reply;
  return { ...reply, groupView: await projectGroups(reply.state) };
}

export function create(observation: UrlTab | null = null) {
  return observation
    ? browser.runtime.sendMessage({ type: "stash-url-create", observation })
    : browser.runtime.sendMessage({ type: "stash-create" });
}

export function select(id: string) {
  return browser.runtime.sendMessage({ type: "stash-select", id });
}

export function pin(id: string, pinned: boolean) {
  return browser.runtime.sendMessage({ type: "stash-pin", id, pinned });
}

export function saveRetention(minutes: number) {
  return browser.runtime.sendMessage({ type: "stash-retention", minutes });
}

function submitPair(
  type: "stash-edit" | "stash-delete-duplicate",
  id: string,
  draft: EditDraft,
  noteVersion?: number,
) {
  const command = { type, id, edit: draft, noteVersion };
  const port = mirror;
  if (!port) return browser.runtime.sendMessage(command);
  return new Promise<unknown>((resolve, reject) => {
    submitting = { resolve, reject };
    port.postMessage({ type: "pair-submit", command });
  });
}

export function edit(id: string, draft: EditDraft) {
  return submitPair("stash-edit", id, draft);
}

export function deleteDuplicate(
  id: string,
  draft: EditDraft,
  noteVersion?: number,
) {
  return submitPair("stash-delete-duplicate", id, draft, noteVersion);
}

export function deletePair(
  id: string,
  pair: CapturedPair,
  noteVersion?: number,
) {
  return browser.runtime.sendMessage({
    type: "stash-delete",
    id,
    pair,
    noteVersion,
  });
}

export function restorePair(
  id: string,
  pair: CapturedPair,
  noteVersion?: number,
) {
  return browser.runtime.sendMessage({
    type: "stash-restore",
    id,
    pair,
    noteVersion,
  });
}

export function clearPairs(
  id: string,
  pairs: CapturedPair[],
  noteVersion?: number,
) {
  return browser.runtime.sendMessage({
    type: "stash-clear",
    id,
    pairs,
    noteVersion,
  });
}

export function deleteStash(id: string, deletion: StashDeletion) {
  return browser.runtime.sendMessage({
    type: "stash-delete-whole",
    id,
    deletion,
  });
}

let renameConnection: ReturnType<typeof connectRename> | undefined;

function connectRename(
  port: Port,
  editor: HTMLTextAreaElement,
  stashId: string,
) {
  let pending:
    { resolve(status: string): void; reject(error: Error): void } | undefined;
  let disconnected = false;

  port.onMessage.addListener((message) => {
    if (message.type !== "rename-result") return;
    pending?.resolve(message.status);
    pending = undefined;
  });
  port.onDisconnect.addListener(() => {
    disconnected = true;
    pending?.reject(new Error("Rename connection closed."));
    pending = undefined;
  });
  editor.addEventListener("input", () => {
    if (!disconnected)
      port.postMessage({ type: "rename-input", name: editor.value });
  });

  return {
    request(message: RenameMessage) {
      return new Promise<string>((resolve, reject) => {
        if (disconnected || pending) {
          reject(new Error("Rename connection is unavailable."));
          return;
        }
        pending = { resolve, reject };
        try {
          port.postMessage(message);
        } catch (error) {
          pending = undefined;
          reject(error);
        }
      });
    },
    close: () => port.disconnect(),
    stashId,
    get name() {
      return editor.value;
    },
  };
}

export async function prepareRename(
  listener: Subscriber,
  id: string,
  expectedName: string | null,
  name: string,
) {
  const editor = document.querySelector<HTMLTextAreaElement>(
    ".rename-stash-input",
  );
  if (!editor) return;
  const { id: windowId } = await browser.windows.getCurrent();
  if (windowId === undefined || !editor.isConnected) return;

  const port = browser.runtime.connect({ name: renamePort });
  renameConnection = connectRename(port, editor, id);
  port.postMessage({ type: "begin-rename", windowId, id, expectedName, name });

  editor.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) event.preventDefault();
  });
  editor.addEventListener("blur", (event) => {
    // Let pointer actions resolve the draft before proceeding, rather than reverting it on blur.
    if (
      pointerInterrupts(event.relatedTarget) ||
      (event.relatedTarget instanceof Element &&
        event.relatedTarget.closest("[data-stash-delete]"))
    )
      return;
    resolveBlur(listener, "RenameBlurred");
  });
  editor.focus();
}

export async function saveRename(name: string) {
  const connection = renameConnection;
  if (!connection) throw new Error("Rename editor is unavailable.");
  const status = await connection.request({
    type: "save-rename",
    name: connection.name ?? name,
  });
  if (status === "Saved" || status === "Missing")
    closeRenameConnection(connection);
  return status;
}

export async function cancelRename() {
  const connection = renameConnection;
  if (!connection) return;
  await connection.request({ type: "cancel-rename" });
  closeRenameConnection(connection);
}

function closeRenameConnection(connection: ReturnType<typeof connectRename>) {
  connection.close();
  if (renameConnection === connection) renameConnection = undefined;
}

export async function takeRenameRecovery() {
  if (typeof browser === "undefined" || !browser.windows) return null;
  const { id: windowId } = await browser.windows.getCurrent();
  return windowId === undefined
    ? null
    : ((await browser.runtime.sendMessage({
        type: "take-rename-recovery",
        windowId,
      })) ?? null);
}

export async function observeStashUrl(): Promise<UrlTab | null> {
  if (typeof browser === "undefined" || !browser.windows || !browser.tabs)
    return null;
  const { id } = await browser.windows.getCurrent();
  if (id === undefined) return null;
  return (
    ((await browser.runtime.sendMessage({
      type: "stash-url-observe",
      windowId: id,
    })) as UrlTab | undefined) ?? null
  );
}

export async function canSetStashUrl() {
  return (await observeStashUrl()) !== null;
}

export function setStashUrlFromTab(
  id: string,
  urlEdit: UrlEdit,
  observation: UrlTab | null,
) {
  return observation
    ? browser.runtime.sendMessage({
        type: "stash-url-set-tab",
        id,
        urlEdit,
        observation,
      })
    : { status: "Unavailable" };
}

export async function copyStashUrl(id: string, creationUrl: string) {
  const url = await browser.runtime.sendMessage({
    type: "stash-url-read",
    id,
    creationUrl,
  });
  if (typeof url !== "string") return false;
  await writePairText(url);
  return true;
}

export async function openAlertSource(url: string) {
  const { id: windowId } = await browser.windows.getCurrent();
  if (windowId === undefined) return false;
  return browser.runtime.sendMessage({
    type: "alert-source-open",
    url,
    windowId,
  });
}

export function showEvidenceDialog() {
  const dialog = document.querySelector<HTMLDialogElement>(
    "#section-dialog:not([open])",
  );
  dialog?.showModal();
}

export async function openStashUrl(id: string, url: string) {
  const { id: windowId } = await browser.windows.getCurrent();
  if (windowId === undefined) return false;
  return browser.runtime.sendMessage({
    type: "stash-url-open",
    id,
    url,
    windowId,
  });
}

export function clearStashUrl(id: string, urlEdit: UrlEdit) {
  return browser.runtime.sendMessage({ type: "stash-url-edit", id, urlEdit });
}

let urlConnection: ReturnType<typeof connectUrlEditor> | undefined;

function connectUrlEditor(port: Port, editor: HTMLInputElement) {
  let pending:
    | { resolve(result: UrlEditOutcome): void; reject(error: Error): void }
    | undefined;
  let disconnected = false;

  port.onMessage.addListener((message) => {
    if (message.type !== "url-edit-result") return;
    pending?.resolve(message.result);
    pending = undefined;
  });
  port.onDisconnect.addListener(() => {
    disconnected = true;
    pending?.reject(new Error("URL editor connection closed."));
    pending = undefined;
  });
  const credentials = editor.parentElement?.querySelector<HTMLElement>(
    ".stash-url-credentials",
  );
  let removed = false;
  editor.addEventListener("input", () => {
    const draft = sanitizeStashUrl(editor.value);
    if (draft?.removedCredentials) {
      editor.value = draft.url;
      removed = true;
      if (credentials) credentials.hidden = false;
    }
    if (!disconnected)
      port.postMessage({
        type: "url-edit-input",
        draft: draft && { ...draft, removedCredentials: removed },
      });
  });
  return {
    request(type: "url-edit-save" | "url-edit-cancel") {
      return new Promise<UrlEditOutcome>((resolve, reject) => {
        if (disconnected || pending) {
          reject(new Error("URL editor connection is unavailable."));
          return;
        }
        pending = { resolve, reject };
        try {
          port.postMessage({ type });
        } catch (error) {
          pending = undefined;
          reject(error);
        }
      });
    },
    close: () => {
      if (!disconnected) port.disconnect();
    },
  };
}

export async function prepareUrlEditor(
  listener: Subscriber,
  id: string,
  expected: UrlEdit,
) {
  const editor = document.querySelector<HTMLInputElement>(".stash-url-input");
  if (!editor) return;
  const { id: windowId } = await browser.windows.getCurrent();
  if (windowId === undefined || !editor.isConnected) return;

  urlConnection?.close();
  const port = browser.runtime.connect({ name: urlEditorPort });
  const connection = connectUrlEditor(port, editor);
  urlConnection = connection;
  port.postMessage({ type: "url-edit-begin", windowId, id, expected });

  editor.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      resolveBlur(listener, "UrlEntered");
    } else if (event.key === "Escape") {
      event.preventDefault();
      const cancellation = finishUrlConnection(connection, "url-edit-cancel");
      void cancellation
        .then(
          () => listener.invokeMethodAsync("UrlCanceled"),
          () => listener.invokeMethodAsync("UrlCancelFailed"),
        )
        .catch(() => undefined);
    }
  });
  editor.addEventListener("blur", (event) => {
    if (
      pointerInterrupts(event.relatedTarget) ||
      (event.relatedTarget instanceof Element &&
        event.relatedTarget.closest("[data-edit-interruption]"))
    )
      return;
    resolveBlur(listener, "UrlBlurred");
  });
  editor.focus();
}

async function finishUrlConnection(
  connection: NonNullable<typeof urlConnection>,
  type: "url-edit-save" | "url-edit-cancel",
) {
  const result = await connection.request(type);
  if (["Saved", "Missing", "Canceled"].includes(result.status ?? "")) {
    if (urlConnection === connection) urlConnection = undefined;
    connection.close();
  }
  return result;
}

export function saveStashUrl() {
  if (!urlConnection) throw new Error("URL editor is unavailable.");
  return finishUrlConnection(urlConnection, "url-edit-save");
}

export function cancelStashUrl() {
  return urlConnection && finishUrlConnection(urlConnection, "url-edit-cancel");
}

export async function takeUrlRecovery() {
  if (typeof browser === "undefined" || !browser.windows || !browser.tabs)
    return null;
  const { id: windowId } = await browser.windows.getCurrent();
  return windowId === undefined
    ? null
    : ((await browser.runtime.sendMessage({
        type: "take-url-recovery",
        windowId,
      })) ?? null);
}

function observeUrlAvailability(listener: Subscriber, signal: AbortSignal) {
  if (!browser.tabs?.onUpdated || !browser.windows || !browser.permissions)
    return;
  const refresh = () => {
    void listener
      .invokeMethodAsync("RefreshUrlAvailability")
      .catch(() => undefined);
  };
  void browser.windows
    .getCurrent()
    .then(({ id }) => {
      if (signal.aborted || id === undefined) return;
      const switched = (info: { windowId: number }) => {
        if (info.windowId === id) refresh();
      };
      const updated: Parameters<
        typeof browser.tabs.onUpdated.addListener
      >[0] = (_, change, tab) => {
        if (
          tab.windowId === id &&
          tab.active &&
          (change.url !== undefined || change.status === "complete")
        )
          refresh();
      };
      const settingsChanged = (
        changes: Record<string, unknown>,
        area: string,
      ) => {
        if (area === "local" && "siteActivation" in changes) refresh();
      };
      globalThis.addEventListener("focus", refresh, { signal });
      browser.storage.onChanged.addListener(settingsChanged);
      browser.tabs.onActivated.addListener(switched);
      browser.tabs.onUpdated.addListener(updated);
      browser.permissions.onAdded.addListener(refresh);
      browser.permissions.onRemoved.addListener(refresh);
      signal.addEventListener(
        "abort",
        () => {
          browser.storage.onChanged.removeListener?.(settingsChanged);
          browser.tabs.onActivated.removeListener(switched);
          browser.tabs.onUpdated.removeListener(updated);
          browser.permissions.onAdded.removeListener?.(refresh);
          browser.permissions.onRemoved.removeListener?.(refresh);
        },
        { once: true },
      );
    })
    .catch(() => undefined);
}

export async function updateInsights(insight: unknown, id?: string) {
  const result = await browser.runtime.sendMessage({
    type: "stash-insights",
    insight,
    id,
  });
  if ((result as { status?: string })?.status !== "Saved")
    throw new Error("Insight change rejected.");
}

export function insertDefault(
  insertion: import("./store.js").DefaultInsertion,
  append: boolean,
) {
  return browser.runtime.sendMessage({
    type: "stash-note",
    id: insertion.id,
    insertion,
    append,
  });
}

export function saveNotes(id: string, noteVersion: number, notes: unknown) {
  return browser.runtime.sendMessage({
    type: "stash-note",
    id,
    noteVersion,
    notes,
  });
}

export function saveBookmarks(id: string, bookmarks: unknown) {
  return browser.runtime.sendMessage({
    type: "stash-bookmarks",
    id,
    bookmarks,
  });
}

export { attachNotebook, positionNotebook } from "./notebook.js";

export async function querySources() {
  const { exchange } = await import("../templates/library-store.js");
  return (await exchange()).library.items;
}

export function section(id: string, section: unknown, noteVersion?: number) {
  return browser.runtime.sendMessage({
    type: "stash-section",
    id,
    section,
    noteVersion,
  });
}
