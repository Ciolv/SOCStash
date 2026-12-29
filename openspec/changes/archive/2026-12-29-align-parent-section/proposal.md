<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts need the same quick controls for evidence outside sub-stashes as for grouped evidence.
The parent heading currently has a different size and alignment and no section controls.

## What Changes

- Give Case level and Ungrouped their own disclosure, count, copy and confirmed deletion actions.
- Align all section labels and use the existing smaller parent text size, with a tighter grip and disclosure gap.
- Keep the parent fixed last and the ordinary flat view unchanged.

## Capabilities

### Modified Capabilities

- `sub-stashes`: Align section headings and add scoped actions for unassigned evidence.

## Impact

Core saves parent expansion and processes removal. The common sidebar controls and Firefox host expose
the actions. Update SUB-01 and CAP-07, analyst guidance, Core tests and browser workflows.
