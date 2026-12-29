<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Block destructive confirmations

## Why

Delete stash already keeps attention on the decision. Clear all pairs and several other destructive prompts
allow competing sidebar actions while an analyst decides what to keep.

## What Changes

- Use the Delete stash modal pattern for destructive confirmations and both clear paths.
- Protect permanent removals and Notes replacement with explicit choices.
- Keep one import review, including when conflict decisions can replace saved data.
- Preserve existing Undo, stale-state checks and automatic expiry.

## Capabilities

### Modified Capabilities

- `sidebar-rendering` defines the shared modal contract under USE-01.
- `pair-removal` specifies modal clearing under CAP-07.
- `sidebar-preferences` specifies blocking import reviews under PREF-01.

## Impact

Common Razor controls, Firefox sidebar callers, keyboard and accessibility tests, and analyst guidance.
No storage migration or change to retention policy.
