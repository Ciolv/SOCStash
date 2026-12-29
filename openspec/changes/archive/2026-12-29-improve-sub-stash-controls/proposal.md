<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts see two different menu styles in one sidebar and must scroll to a heading to move
evidence into a long section.

## What Changes

Reuse the stash action menu styling and icons in Captured fields and section menus.
Accept a field dropped on any row of an expanded section as well as on its heading.

## Capabilities

### Modified Capabilities

- `sidebar-rendering` aligns the three menu surfaces under USE-01.
- `sub-stashes` expands the field drop target under SUB-01.

## Impact

Common Razor controls, Firefox sidebar styling and drag events, analyst guidance and rendered tests.
Existing Core move and reorder commands remain unchanged.
