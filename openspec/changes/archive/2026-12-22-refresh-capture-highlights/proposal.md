<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Ctrl currently draws square blue boxes over detected pairs. Analysts need a clear cue that belongs to
SOCStash and remains readable across different investigation sites.

## What Changes

- Give Ctrl highlights rounded green outlines with a contrasting edge for light and dark surfaces.
- Respect forced colors and keep underlying values visible and selectable.
- Retain CAP-03 detection, geometry and lifetime and CAP-04 interaction behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `detected-pair-capture` adds appearance and accessibility criteria to read-only highlights.

## Impact

Only Firefox overlay styling and browser tests change. Existing CAP-03 coverage remains partial.
No permissions, settings, dependencies or field detection rules change.
