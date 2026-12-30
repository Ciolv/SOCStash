// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { attachCompletion } from "../completion.js";

type Choice = {
  seq: number | null;
  macro: string | null;
  label: string;
  description: string | null;
  sectionId: string | null;
};

export function attachNotebook(
  field: HTMLTextAreaElement,
  listener: { invokeMethod(name: string, ...args: unknown[]): unknown },
) {
  // Synchronous WASM calls keep caret offsets paired with the exact input event.
  const input = (pasted = false) =>
    listener.invokeMethod("Input", field.value, field.selectionStart, pasted);
  field.addEventListener("input", (event) => {
    if (event instanceof InputEvent && !event.isComposing)
      input(event.inputType === "insertFromPaste");
  });
  attachCompletion(
    field,
    (text, caret) =>
      listener.invokeMethod("SuggestNotes", text, caret) as Choice[],
    (choice) => choice,
    (a, b) =>
      a.seq === b.seq &&
      a.macro === b.macro &&
      a.sectionId === b.sectionId &&
      a.label === b.label &&
      a.description === b.description,
    (choice, text, caret) =>
      listener.invokeMethod(
        "CompleteNote",
        text,
        caret,
        choice.seq,
        choice.macro,
        choice.sectionId,
      ),
  );
  field.addEventListener("compositionend", () => input());
  field.addEventListener("beforeinput", (event) => {
    if (event.inputType !== "historyUndo" && event.inputType !== "historyRedo")
      return;
    if (!event.cancelable) return;
    event.preventDefault();
    listener.invokeMethod("History", event.inputType === "historyRedo");
  });
  field.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    listener.invokeMethod("History", key === "y" || event.shiftKey);
  });
}
export function positionNotebook(field: HTMLTextAreaElement, caret?: number) {
  if (caret !== undefined) {
    field.focus();
    field.setSelectionRange(caret, caret);
  }
  return [field.selectionStart, field.selectionEnd];
}
