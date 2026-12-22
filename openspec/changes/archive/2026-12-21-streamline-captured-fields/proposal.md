<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts reuse field names and values independently while investigating an alert. Current USE-02 copies a complete
pair from either field and repeated editing controls make captured data hard to scan.

## What Changes

- **BREAKING** Amend USE-02 to copy the clicked name or value alone. Keep literal pair output on a dedicated
  action and the existing focused-row keyboard shortcut. Preserve bulk copy and selection.
- Replace repeated edit and delete buttons with a contextual menu. Keep double-click editing, add F2 and
  preserve validation, traversal, removal and undo under CAP-06 and CAP-07.
- Fit compact rows and editors to the available width with keyboard, touch and pointer access.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `pair-copy`: Distinguish field copy from whole-pair copy and localize the result.
- `pair-editing`: Provide responsive row actions and keyboard access to the editor.

## Impact

On feat/sidebar-redesign this affects Firefox StashPanel, sidebar event delegation, localized strings, styles,
requirements, coverage and browser tests. No storage migration, permission, query adapter or dependency change.
