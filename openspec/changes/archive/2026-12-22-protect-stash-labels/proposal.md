<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

STASH-06 §2 is partial. A custom name can match the fallback of an existing or future stash.
Duplicate custom names are intentional under §5, so rejecting that input would violate the naming rules.

## What Changes

Allocate a new durable fallback for an unnamed stash whenever its current localized label is taken.
Keep the original creation number, stored identity and analyst names.

## Capabilities

### Modified Capabilities

- `analyst-stashes` keeps unnamed labels distinct across creation, rename, name removal and upgrades.

## Impact

Core resolves collisions. Firefox supplies its localized format and uses the resulting number in feedback and the panel.
No permission or dependency changes are needed.
