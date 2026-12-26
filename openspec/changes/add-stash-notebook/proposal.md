<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Analysts need to write findings alongside the evidence they capture. Repeating a value in plain
text can leave a stale account after correction or removal.

## What Changes

- Give each stash one autosaved Markdown notebook. Editing counts as investigation activity.
- Present it as **Notes**, initially expanded immediately below Analysis templates.
- Insert references using a picker, autocomplete or exact value recognition. Keep them attached
  to their original captures. Warn before removing evidence.
- Show typed suggestions beside the caret. Keep the explicit insertion picker in the editor controls.
- Resolve live values for safe preview and copying. Keep undo and redo only in the open editor.

## Capabilities

### New Capabilities

- `stash-notebook` defines the editing, resolution and persistence rules of WF-01.

### Modified Capabilities

- `pair-removal` requires confirmation before breaking a notebook reference and identifies the field and owner.

## Impact

Core stash rules, background transactions, sidebar components, Firefox input and clipboard
adapters, analyst documentation and tests. No additional permission or external content.
