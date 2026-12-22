<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

STASH-06 leaves the meaning of ordering ambiguous when a rename resets activity.
STASH-10 does not distinguish automatic stash creation from a request made in a specific tab.

## What Changes

Clarify how an actual rename affects recency and which creation paths record a URL.
Retain existing behavior and add regression coverage.

## Capabilities

### Modified Capabilities

- `analyst-stashes` clarifies rename order and automatic creation.

## Impact

Update requirements, evidence and tests. No storage migration or permission change is needed.
