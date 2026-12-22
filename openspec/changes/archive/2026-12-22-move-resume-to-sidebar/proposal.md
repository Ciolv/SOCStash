<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The current GRP-01 prompt overlays the analyst's website. Keeping resume in the investigation sidebar
leaves page controls and keyboard navigation uninterrupted.

## What Changes

- Replace the website prompt with a themed sidebar banner scoped to the current window and active tab.
- Preserve eligibility, expiry, activation, dismissal and suppression. Never auto-open the sidebar.
- Revise GRP-01 §5, §11 and BIND-03 §5, which currently prescribe a page overlay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-resume` moves the temporary choice into the Firefox sidebar.

## Impact

Update Firefox background messaging, page instrumentation, sidebar rendering, documentation and tests
on the existing sidebar redesign branch. No new permissions or changes to stored data.
