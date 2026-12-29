<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Starting an edit expands the field across its row, displacing the adjacent evidence and the rows below.
Analysts need to compare a field with its neighbour while correcting it.

## What Changes

- Keep the editor, save and cancel controls together in the selected field's existing column.
- Preserve the original footprint of wrapped values and the stacked layout in narrow sidebars.
- Allow extra space for validation and duplicate resolution.

## Capabilities

### Modified Capabilities

- `pair-editing`: Clarify compact editing under CAP-06.

## Impact

Adjust the sidebar's field markup and styles, rendered workflow tests and analyst guide.
Storage, keyboard commands and capture policy stay unchanged.
