<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can mistake the choices to move or permanently remove captured fields for ordinary text.
Other evidence controls introduced with sub-stashes should also match the existing sidebar conventions.

## What Changes

- Reuse the sidebar confirmation pattern for section deletion, including parent fields.
- Present field summaries and destination choices consistently across evidence dialogs.
- Check other sub-stash controls for deviations and use the shared action menu for captured fields.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sub-stashes`: Require consistent, accessible action menus, confirmations and evidence choices.

## Impact

Shared Razor components, Firefox sidebar styling, tests and documentation change. Storage and commands stay unchanged.
