<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Detected capture already creates a stash when needed but only confirms the saved pair.
The analyst cannot tell that capture also changed the active stash.

## What Changes

- Confirm creation and activation together with the detected pair under STASH-03 §2, STASH-04 §7 and CAP-04 §8.
- Preserve the existing feedback for subsequent captures, duplicates and failures.

## Capabilities

### Modified Capabilities

- `analyst-stashes` makes the first detected capture confirmation explicit.

## Impact

Only Firefox capture feedback, English messages and rendered workflows change. Storage and permissions stay the same.
