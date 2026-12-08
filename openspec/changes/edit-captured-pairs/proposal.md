<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can capture and inspect pairs, but cannot correct a mistaken key or value without capturing it again.
Editing is an MVP capability and a prerequisite for the specified single-click copy interaction.

## What Changes

- Add in-place editing of captured keys and values in the active stash, including keyboard access, validation,
  duplicate resolution, safe interruption, and persistent updates under `CAP-06`.
- Preserve captured provenance and ordering, and update edit and stash activity timestamps.
- Support the final, non-undoable duplicate-resolution deletion required by `CAP-06 §8`, without claiming
  general deletion coverage.
- Keep clipboard actions, general pair deletion and undo, automatic detection, templates, and pin management
  outside this slice. Apply editing to pinned stashes if such records exist, without adding pin management.

## Capabilities

### New Capabilities

- `pair-editing`: Correct individual captured fields safely in the sidebar.

### Modified Capabilities

None.

## Impact

Shared stash commands and persisted records, Firefox transaction and sidebar adapters, Blazor UI, localized
messages, and layered tests will change. Existing stored stashes must remain readable. No new runtime dependency
is planned. Coverage remains unchanged until implementation is verified and the change is archived.
