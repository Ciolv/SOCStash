// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { attachCompletion } from "../completion.js";

type Edit = {
  key: string;
  start: number;
  end: number;
  text: string;
  description?: string | null;
};
export type CompletionSource = {
  invokeMethod(method: string, id: string, text: string, caret: number): Edit[];
};

const connected = new WeakSet<HTMLTextAreaElement>();

export function attachChoices(
  field: HTMLTextAreaElement,
  source: CompletionSource,
  changed = false,
) {
  if (changed) field.dispatchEvent(new Event("contextchanged"));
  if (connected.has(field)) return;
  connected.add(field);
  attachCompletion(
    field,
    (text, caret) =>
      source.invokeMethod("SuggestFields", field.id, text, caret),
    (choice) =>
      choice.description
        ? { label: choice.text, description: choice.description }
        : choice.key,
    (a, b) =>
      a.key === b.key &&
      a.text === b.text &&
      a.start === b.start &&
      a.end === b.end,
    (edit, _, caret) => {
      field.setSelectionRange(edit.start, edit.end);
      // Firefox keeps an insertText command in the native textarea undo stack.
      if (!document.execCommand("insertText", false, edit.text))
        field.setSelectionRange(caret, caret);
    },
  );
}
