<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Reuse vacated stash labels

## Why

Repeated deletion and expiry can leave a single active investigation labelled Stash 217.
Analysts need short labels without losing the stable identity used by commands.

## What Changes

- Allocate the next displayed number above every surviving stash, starting at one for an empty workspace.
- Keep existing stash labels stable, skip localized name collisions and preserve the internal creation counter.

## Capabilities

### Modified Capabilities

- `analyst-stashes` updates STASH-06 fallback labels for explicit creation, deletion and expiry.

## Impact

Core allocates labels within the existing stash transaction. Browser consumers keep their current format and storage.
