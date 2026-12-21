<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

The sidebar already records creation URLs but still lists unrelated investigations together.
Analysts need explicit grouping without granting site permissions or moving evidence.

## What Changes

- Define URL groups and aliases, with a preview of optional initial groups (GRP-02 and GRP-03).
- Offer three synchronized list layouts with group navigation independent of capture (GRP-04).
- Transfer versioned settings separately from activation permissions.

## Capabilities

### New Capabilities

- `stash-groups` covers configuration, membership and navigation.

### Modified Capabilities

- `analyst-stashes` replaces flat list presentation with grouped access (STASH-01 and USE-01).

## Impact

Firefox sidebar, local storage and URL matching. No new permissions or changes to stash records.
Language policies and resume prompts are separate features.
