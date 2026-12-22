<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Both selection gestures already open the same CAP-02 field prompt. Its default controls, white background
and fixed positioning estimates diverge from the redesigned Firefox interface.

## What Changes

- Match the capture prompt to the compact green design in light, dark and forced colors.
- Keep the selected text, field name, validation and actions accessible near viewport edges.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection-capture` adds visual and placement criteria to the existing manual prompt.

## Impact

Firefox page instrumentation, rendered tests and coverage notes on the existing sidebar redesign branch.
This leaves the partial CAP-02 scope, permissions, shortcuts and save behavior unchanged.
