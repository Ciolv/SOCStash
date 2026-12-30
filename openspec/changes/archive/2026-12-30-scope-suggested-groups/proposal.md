<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Suggest groups from saved URLs starts a group creation workflow.
Its current placement on the group list separates it from Add group.

## What Changes

- Offer suggestions only when adding groups and discard unconfirmed choices on cancellation.
- Preserve explicit preview and confirmation under GRP-02 §15.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-groups` limits host suggestions to a new group draft.

## Impact

Update Firefox group settings, workflow tests, user guidance and screenshots.
No changes to storage or matching.
