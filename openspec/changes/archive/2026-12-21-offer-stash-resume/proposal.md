<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Offer to resume an investigation

## Why

The creation URL controls already open or copy a saved record. As the requirement coverage index
records, returning to the same record independently still requires finding the right stash by hand.

## What Changes

- Offer one retained investigation in the authorized page on activation or new document navigation.
- Support temporary and site-wide dismissal and settings for pausing or restoring offers.
- Exclude tabs opened via the stash URL control and revalidate the document before switching.

## Capabilities

### New Capabilities

- `stash-resume` covers the offer lifecycle and its Firefox binding under GRP-01 and BIND-03 §4–6.

### Modified Capabilities

None. Exact ownership and selection remain unchanged.

## Impact

Firefox background observation, instrumented pages, sidebar settings, local and session storage,
and tests. No new permission or external communication. Shared settings transfer and group layout
belong to the grouping capability.
