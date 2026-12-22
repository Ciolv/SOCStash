<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

The stash record requires an immutable createdAt. Activity timestamps change during an investigation.

## What Changes

Record creation once per new stash and keep existing records readable.

## Capabilities

### Modified Capabilities

- `analyst-stashes` extends the contract for immutable stash creation times.

## Impact

Update the core stash record and verify Firefox serialization without changing expiry or list order.
