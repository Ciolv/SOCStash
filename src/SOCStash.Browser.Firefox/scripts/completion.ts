// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { anchor } from "./caret.js";

export function attachCompletion<T>(
  field: HTMLTextAreaElement,
  suggest: (text: string, caret: number) => T[],
  label: (choice: T) => string,
  matches: (shown: T, current: T) => boolean,
  insert: (choice: T, text: string, caret: number) => void,
) {
  const target = document.getElementById(
    field.getAttribute("aria-controls") ?? "",
  );
  if (!target) return;
  const list = target;
  const status = list.nextElementSibling!;
  let release: (() => void) | undefined;
  let selected = -1;
  let inserting = false;
  let text = "";
  let caret = -1;
  let choices: T[] = [];

  function close() {
    release?.();
    release = undefined;
    text = "";
    caret = -1;
    choices = [];
    selected = -1;
    field.removeAttribute("aria-activedescendant");
    list.hidden = true;
    list.replaceChildren();
    status.textContent = "";
  }

  field.addEventListener("contextchanged", close);

  function lookup() {
    if (
      document.activeElement !== field ||
      field.selectionStart !== field.selectionEnd
    )
      return [];
    try {
      return suggest(field.value, field.selectionStart);
    } catch {
      return [];
    }
  }

  function accept(index: number) {
    const edit = choices[index];
    const original = text;
    const position = caret;
    close();
    if (!edit || field.value !== original || field.selectionStart !== position)
      return;
    const current = lookup()[index];
    if (!current || !matches(edit, current)) return;
    inserting = true;
    try {
      insert(current, original, position);
    } finally {
      inserting = false;
    }
  }

  field.addEventListener("input", (event) => {
    close();
    if (
      inserting ||
      !(event instanceof InputEvent) ||
      event.isComposing ||
      !event.inputType.startsWith("insert")
    )
      return;
    choices = lookup();
    if (!choices.length) return;
    text = field.value;
    caret = field.selectionStart;
    list.hidden = false;
    choices.forEach((choice, index) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + index;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      row.textContent = label(choice);
      row.addEventListener("mousedown", (event) => event.preventDefault());
      row.addEventListener("click", () => accept(index));
      list.append(row);
    });
    release = anchor(field, list, close);
    status.textContent =
      list.getAttribute("aria-label") + " (" + choices.length + ")";
  });
  field.addEventListener("blur", close);
  field.addEventListener("compositionstart", close);
  field.addEventListener("selectionchange", () => {
    if (
      choices.length &&
      (caret !== field.selectionStart || caret !== field.selectionEnd)
    )
      close();
  });
  field.addEventListener("keydown", (event) => {
    if (
      !choices.length ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const { key } = event;
    if (key === "Escape" || (key === "Enter" && selected >= 0)) {
      event.preventDefault();
      event.stopPropagation();
      if (key === "Escape") close();
      else accept(selected);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const last = choices.length - 1;
      const next = key === "ArrowDown" ? selected + 1 : selected - 1;
      selected = next < 0 ? last : next > last ? 0 : next;
      Array.from(list.children).forEach((row, i) =>
        row.setAttribute("aria-selected", String(selected === i)),
      );
      const active = list.children[selected] as HTMLElement;
      field.setAttribute("aria-activedescendant", active.id);
      if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop;
      else if (
        active.offsetTop + active.offsetHeight >
        list.scrollTop + list.clientHeight
      )
        list.scrollTop =
          active.offsetTop + active.offsetHeight - list.clientHeight;
    }
  });
}
