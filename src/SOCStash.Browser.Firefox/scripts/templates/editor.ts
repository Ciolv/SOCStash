// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { attachChoices, type CompletionSource } from "./choices.js";

// Use native text until the rendered tokens match the current edit, including during IME.
const connected = new WeakSet<HTMLTextAreaElement>();
const composing = new WeakSet<HTMLTextAreaElement>();

export function setupEditor(
  form: HTMLFormElement,
  source?: CompletionSource,
  changed = false,
) {
  const box = form.querySelector(".query-editor:not([hidden])");
  const field = box?.querySelector("textarea");
  const mirror = box?.querySelector("pre");
  if (!box || !field || !mirror) return;

  if (changed) field.dispatchEvent(new Event("contextchanged"));

  const align = () => {
    mirror.scrollTop = field.scrollTop;
    mirror.scrollLeft = field.scrollLeft;
  };
  const showNative = () => box.removeAttribute("data-highlight");
  const refresh = () => {
    if (
      composing.has(field) ||
      mirror.textContent.replace(/\r\n?/g, "\n") !== field.value
    )
      return showNative();
    box.setAttribute("data-highlight", "");
    align();
  };

  if (!connected.has(field)) {
    field.addEventListener("scroll", align);
    field.addEventListener("input", showNative);
    field.addEventListener("compositionstart", () => {
      composing.add(field);
      showNative();
    });
    field.addEventListener("compositionend", () => {
      composing.delete(field);
      refresh();
    });
    if (source) attachChoices(field, source);
    connected.add(field);
  }
  refresh();
}
