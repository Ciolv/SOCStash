<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Unify autocomplete selection in Notes and Query source

## Why

On main, moving the mouse over a suggestion changes its background while Enter still acts on the last keyboard
choice or inserts a newline. An analyst can insert the wrong reference even though the desired row looks selected.

## What Changes

- Give the mouse and arrow keys one active suggestion. Enter accepts the highlighted choice and retains focus.
- Use the sidebar menu surface and distinguish Notes tokens from their descriptions.
- Preserve free typing, dismissal, click acceptance, caret placement and native query undo.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-notebook` extends WF-01 §2 and §7 to cover hover selection for captures and live placeholders.
- `query-templates` extends TPL-01 §11 to cover switching input methods and undoing a completion.

## Impact

The shared Firefox completion control, Notes labels and Query editor binding change. Storage, matching rules,
permissions and dependencies stay unchanged. The existing Firefox workflows and user guides cover both editors.

This proposal records work initially implemented on the branch before the OpenSpec change was created.
The proposed behavior is pending review. The published specifications remain unchanged until archive.
