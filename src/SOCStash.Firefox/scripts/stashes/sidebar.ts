// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export { translate } from "../activation/controls.js";
import type { CapturedPair, StashRequest } from "./store.js";

type EditDraft = Extract<
  StashRequest,
  { type: "stash-edit" | "stash-delete-duplicate" }
>["edit"];

type Subscriber = { invokeMethodAsync(name: string): Promise<unknown> };

let refresh: ((message: { type: string }) => void) | undefined;

export function observe(listener: Subscriber) {
  if (typeof browser !== "undefined") {
    unobserve();
    refresh = (message) => {
      if (message.type === "stash-changed") {
        void listener
          .invokeMethodAsync("RefreshStashes")
          .catch(() => undefined);
      }
    };
    browser.runtime.onMessage.addListener(refresh);
  }
}

export function unobserve() {
  if (refresh) {
    browser.runtime.onMessage.removeListener(refresh);
    refresh = undefined;
  }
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
