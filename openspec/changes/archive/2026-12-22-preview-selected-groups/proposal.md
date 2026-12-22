<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

GRP-02 §15 already previews individual hosts. Selecting a parent domain and its subdomain can
count the same stash twice because the current preview tests each host alone.

## What Changes

Recalculate the displayed counts on each checkbox change using the same precedence as saved groups.
Keep the existing confirmation step and show the effect of adding each unchecked host.

## Capabilities

### Modified Capabilities

- `stash-groups` under GRP-02 §4–5 and §15.

## Impact

Only host suggestions, the sidebar preview and tests change. Storage and activation remain unchanged.
