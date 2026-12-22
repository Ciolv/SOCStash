<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The Firefox audit found clipped menus, capture notices that hide the destination, inconsistent controls
and validation messages that can point to the wrong action. See the audit in `docs/reference/ui-audit.md`
for individual cases and how to check them.

## What Changes

- Align interaction and feedback in CAP-01 through CAP-04, PREF-01, USE-01 and TPL-01 through TPL-03.
- Keep actions reachable in narrow layouts, including after resize, and respect appearance and forced colors.
- Preserve full field data, authorization, focus, confirmation and transfer behavior.

## Capabilities

### Modified Capabilities

- `sidebar-rendering` covers common layout, navigation and feedback across extension surfaces.

## Impact

Firefox presentation, local UI state, regression tests and reference documentation. No storage migration.
