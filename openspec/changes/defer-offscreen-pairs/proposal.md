<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Keep large stashes responsive

## Why

USE-01 §9–12 requires a keyboard-accessible view of at least 1,000 pairs.
The existing ordered list lays out the controls and long strings of every row eagerly.

## What Changes

Defer work on distant rows while preserving native selection, numbering and focus.

## Capabilities

### New Capabilities

- `sidebar-rendering` defines the large-list behavior.

## Impact

Firefox sidebar styling and rendered workflow tests change. Storage and capture are unaffected.
