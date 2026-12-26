// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

type Edit = { key: string; start: number; end: number; text: string };
export type CompletionSource = {
  invokeMethod(method: string, id: string, text: string, caret: number): Edit[];
};

export function attachChoices(
  field: HTMLTextAreaElement,
  source: CompletionSource,
) {
  const box = field.closest(".query-editor")!;
  const list = box.querySelector<HTMLElement>(".query-matches")!;
  const status = box.querySelector<HTMLElement>('[role="status"]')!;
  let selected = -1;
  let inserting = false;
  let text = "";
  let caret = -1;
  let choices: Edit[] = [];

  function close() {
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
      return source.invokeMethod(
        "SuggestFields",
        field.id,
        field.value,
        field.selectionStart,
      );
    } catch {
      return [];
    }
  }

  function accept(index: number) {
    const edit = choices[index];
    close();
    if (
      !edit ||
      field.value !== text ||
      field.selectionStart !== caret ||
      !lookup().some((item) => item.key === edit.key && item.text === edit.text)
    )
      return;
    inserting = true;
    try {
      field.setSelectionRange(edit.start, edit.end);
      // Firefox keeps an insertText command in the native textarea undo stack.
      if (!document.execCommand("insertText", false, edit.text))
        field.setSelectionRange(caret, caret);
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
    text = field.value;
    caret = field.selectionStart;
    choices = lookup();
    if (!choices.length) return;
    list.hidden = false;
    choices.forEach((choice, index) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + index;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
      row.textContent = choice.key;
      row.addEventListener("mousedown", (event) => event.preventDefault());
      row.addEventListener("click", () => accept(index));
      list.append(row);
    });
    status.textContent =
      list.getAttribute("aria-label") + " (" + choices.length + ")";
  });
  field.addEventListener("blur", close);
  field.addEventListener("compositionstart", close);
  field.addEventListener("selectionchange", () => {
    if (caret !== field.selectionStart || caret !== field.selectionEnd) close();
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
      const active = list.children[selected];
      field.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    }
  });
}
