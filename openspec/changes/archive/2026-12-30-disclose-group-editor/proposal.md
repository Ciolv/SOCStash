<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The group form occupies scarce sidebar space while analysts review their groups.
Cancel currently clears the form and leaves it visible.

## What Changes

- Offer Add group and Edit group as explicit ways to open the form.
- Return to the group list on successful save or cancellation and retain failed edits for correction.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-groups` gains an explicit editor workflow for GRP-02 and GRP-03.

## Impact

Firefox group settings reuse the shared editor actions. Update component and Firefox tests and guides.
The stored settings, workspace aliases and group matching rules stay unchanged.
