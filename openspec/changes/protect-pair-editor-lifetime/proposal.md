<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Preserve a pair edit across sidebar closure

## Why

The sidebar handles blur while mounted but can disappear before its asynchronous save runs.
This leaves a gap in CAP-06 §10 and §13.

## What Changes

- Let the background finish a pending field edit if Firefox destroys the panel.
- Report a rejected edit when that window opens the panel again.

## Capabilities

### Modified Capabilities

- `pair-editing` covers the lifetime of a field draft under BIND-02 §5.

## Impact

Only Firefox sidebar and background messaging change. The existing stash transaction validates edits.
