// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export { translate } from "../activation/controls.js";
import type { CapturedPair, StashRequest } from "./store.js";

type EditDraft = Extract<
  StashRequest,
  { type: "stash-edit" | "stash-delete-duplicate" }
>["edit"];

type Subscriber = {
  invokeMethodAsync(name: string, ...args: unknown[]): Promise<unknown>;
};

let refresh: ((message: { type: string }) => void) | undefined;
let copyEvents: AbortController | undefined;
const pointerCopyDelay = 500;

export function observe(listener: Subscriber) {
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
  if (typeof browser !== "undefined") {
    refresh = (message) => {
      if (message.type === "stash-changed") {
        void listener
          .invokeMethodAsync("RefreshStashes")
          .catch(() => undefined);
      }
    };
    browser.runtime.onMessage.addListener(refresh);
  }

  return mac ? "Delete Meta+C" : "Delete Control+C";
}

export function unobserve() {
  copyEvents?.abort();
  copyEvents = undefined;
  if (refresh) {
    browser.runtime.onMessage.removeListener(refresh);
    refresh = undefined;
  }
}

function observePairClicks(listener: Subscriber, signal: AbortSignal) {
  const pending = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  function cancelPendingCopies() {
    for (const timer of pending.values()) clearTimeout(timer);
    pending.clear();
  }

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

export function prepareEditor(listener: Subscriber) {
  const editor = document.querySelector<HTMLElement>(".edit-field");
  if (!editor || preparedEditors.has(editor)) return;
  preparedEditors.add(editor);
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
      void listener.invokeMethodAsync("EditorBlurred").catch(() => undefined);
    }, 0);
  });
  editor.focus();
}

export function focusStashControl(id: string) {
  document.getElementById(id)?.focus();
}

export function read() {
  if (typeof browser === "undefined") {
    return null;
  }

  return browser.runtime.sendMessage({ type: "stash-read" });
}

export function create() {
  return browser.runtime.sendMessage({ type: "stash-create" });
}

export function select(id: string) {
  return browser.runtime.sendMessage({ type: "stash-select", id });
}

export function edit(id: string, draft: EditDraft) {
  return browser.runtime.sendMessage({ type: "stash-edit", id, edit: draft });
}

export function deleteDuplicate(id: string, draft: EditDraft) {
  return browser.runtime.sendMessage({
    type: "stash-delete-duplicate",
    id,
    edit: draft,
  });
}

export function deletePair(id: string, pair: CapturedPair) {
  return browser.runtime.sendMessage({ type: "stash-delete", id, pair });
}

export function restorePair(id: string, pair: CapturedPair) {
  return browser.runtime.sendMessage({ type: "stash-restore", id, pair });
}

export function clearPairs(id: string, pairs: CapturedPair[]) {
  return browser.runtime.sendMessage({ type: "stash-clear", id, pairs });
}
