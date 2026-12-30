<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

GroupSession currently resets edits by opening a blank draft. The workspace also uses this state for inline aliases.

## Goals / Non-Goals

Give the form a closed state. Preserve the workspace and saved group contracts.

## Decisions

- Empty and populated lists in GroupSettings follow OutcomePanel's library view. Keep the mode selector.
  Offer Add group above the existing settings records. TemplateLibrary requires template selection and filtering,
  so keep group details, Edit and Remove with the existing records.
- Add and Edit replace the list with the group form. Follow OutcomePanel's focus pattern and reuse EditorActions
  for Save group and Cancel. GroupSettings owns pattern focus and return focus, including keyboard use.
- Preserve the disabled fieldset while saving, SettingsError for failures and the template eligibility hint.
  Preserve drafts across category navigation.
- Keep host suggestions, empty results, selected counts and JsonTransferActions in the list.
  Retain GroupSettings' ImportReview dialog and DeleteConfirmation with their cancel and confirm paths.
- Keep StashPanel's inline alias editing and focus independent of the preference form.

## Risks / Trade-offs

The group session shares reset paths across save, removal, import and alias editing.
Check that none opens an empty draft. Compare the list and form with Analysis templates in Firefox at narrow,
medium and wide widths, in light and dark themes, with keyboard focus and long text.
