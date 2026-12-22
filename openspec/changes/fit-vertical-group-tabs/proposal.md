<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

GRP-04 §6 and BIND-03 §7 require bottom-to-top group labels. The current vertical grid
reads in the opposite direction and can scroll before exhausting its width budget.

## What Changes

Rotate vertical labels, fit complete rows and columns within the switcher and keep overflow in
one group region. Verify the layout with many groups at several Firefox viewport sizes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sidebar-rendering` specifies the vertical switcher layout at and beyond its width limit.

## Impact

Only Firefox switcher styles, sizing logic and browser tests change. Stash data and settings stay intact.
