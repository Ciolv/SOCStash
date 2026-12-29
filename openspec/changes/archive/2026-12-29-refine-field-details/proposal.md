<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Field details displays SUB-01 evidence as consecutive lines of text. Long URLs dominate the sidebar
and obscure which alert, timestamp and capture method belong together.

## What Changes

- Separate the selected field, sharing status and section membership from its original sources.
- Label each source's metadata and disclose full URLs on demand.
- Keep a visible Close button reachable when reviewing long records.
- Align New sub-stash, Create and move, and Rename with the established form and button styles.

## Capabilities

### Modified Capabilities

- `sub-stashes`: Review capture details in a compact, keyboard-accessible dialog.

## Impact

Shared Razor rendering, Firefox styles, localization, tests and analyst documentation change.
The stored records, source authorization and capture rules stay the same.
