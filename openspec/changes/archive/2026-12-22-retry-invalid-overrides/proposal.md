<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

A failed LANG-04 §5 clear is remembered only by the open sidebar. Reopening after eligibility changes can
silently restore an invalid override.

## What Changes

Remember failed clears locally until reconciled, including for inactive stashes.

## Capabilities

### Modified Capabilities

- `language-pools` retries invalidation across sidebar sessions.

## Impact

Firefox settings and tests. No export or stash schema change.
