// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

export function attachNotebook(
  field: HTMLTextAreaElement,
  listener: { invokeMethod(name: string, ...args: unknown[]): void },
) {
  // Synchronous WASM calls keep caret offsets paired with the exact input event.
  const input = (pasted = false) =>
    listener.invokeMethod("Input", field.value, field.selectionStart, pasted);
  field.addEventListener("input", (event) => {
    if (event instanceof InputEvent && !event.isComposing)
      input(event.inputType === "insertFromPaste");
  });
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
