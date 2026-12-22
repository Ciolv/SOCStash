<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

GRP-01 §2–7 and BIND-03 §4–5 require an eligible event before delivery. Today an authorized
page can queue a future offer even if no inactive investigation matched when the analyst returned.

## What Changes

Check eligibility immediately, retain only the matching stash identity alongside the pending
document and recheck both before delivery. Discard pending events when access or consent changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-resume` binds a delayed offer to its original eligible investigation.

## Impact

Firefox tab observation and its adapter tests change. Storage formats and permissions stay the same.
