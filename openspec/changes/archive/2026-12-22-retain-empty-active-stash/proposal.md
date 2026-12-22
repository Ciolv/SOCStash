<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

An idle analyst can return to a different stash number even though the active stash was already empty.
Replacing it also loses any assigned name, creation URL or language choice.

## What Changes

Exempt the active stash from automatic expiry while it has zero pairs. Keep manual deletion available.

## Capabilities

### Modified Capabilities

- `analyst-stashes` applies the same eligibility rule to pruning and the next sidebar deadline.

## Impact

Update STASH-07, shared retention rules, Firefox dispatch and tests. No stored schema changes.
