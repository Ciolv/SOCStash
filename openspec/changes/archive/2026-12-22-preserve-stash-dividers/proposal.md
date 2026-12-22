<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Pinning another stash can move the active stash below it. The separating line disappears and can stay missing
after unpinning because the active row still follows the recently updated stash.

## What Changes

- Restore the divider above the active summary in the expanded switcher.
- Check the rendered result as pinning and unpinning reorder the list under STASH-01 and STASH-08.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sidebar-rendering` requires consistent dividers between adjacent stash summaries.

## Impact

Only Firefox workspace styling and browser tests change. Existing ordering and retention rules remain in effect.
