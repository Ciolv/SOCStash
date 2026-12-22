<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

STASH-10 §8 requires group context in each list entry. Today it disappears when the group heading scrolls away.

## What Changes

Show a group label in each switcher row. Make the pattern available from that row without exposing record URLs.

## Capabilities

### Modified Capabilities

- `stash-groups` identifies membership on individual rows.

## Impact

Firefox switcher rendering and workflow tests only.
