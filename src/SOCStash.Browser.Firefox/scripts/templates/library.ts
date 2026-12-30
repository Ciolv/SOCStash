// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { downloadJson, readSelection } from "../file-transfer.js";
export {
  activeLibrary,
  exchange,
  observe,
  publish,
  readOrSave,
  unobserve,
  type Library,
} from "./library-store.js";
export { translate } from "../activation/controls.js";
export { writePairText, updateInsights } from "../stashes/sidebar.js";

export function setIndeterminate(input: HTMLInputElement, mixed: boolean) {
  input.indeterminate = mixed;
}

export function restoreTemplateFocus(create: HTMLButtonElement, name: string) {
  // Save has left the DOM. Respect any focus change during the write.
  if (!create || document.activeElement !== document.body) return;
  const edits = create
    .closest("fieldset")
    ?.querySelectorAll<HTMLButtonElement>("[data-edit-template]");
  const edit = Array.from(edits ?? []).find(
    (button) => button.dataset.editTemplate === name,
  );
  (edit ?? create).focus();
}

export function modal(dialog: HTMLDialogElement) {
  if (!dialog.open) dialog.showModal();
}

export function readTemplates(input: HTMLInputElement) {
  return readSelection(input, "strict");
}

export function exportFile(
  json: string,
  confirmSave: boolean,
  filename = "socstash-query-templates.json",
) {
  return downloadJson(json, filename, { confirmSave });
}
