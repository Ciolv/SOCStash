<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

The CAP-02 workflow already supports ordinary selections and live fields. A mixed selection
can lose subsequent Firefox ranges. The archived Firefox idle check also recorded draft loss
when the background port disconnected during entry.

## What Changes

- Collect all selected ranges and recognize field selections made by modifier drag.
- Recover unsent manual drafts after a brief interruption and successful authorization.

## Capabilities

### Modified Capabilities

- `selection-capture` under CAP-02 §1–6, §12 and CAP-01 §13–14.

## Impact

Only Firefox instrumentation and its rendered workflow tests change. Storage and permissions stay unchanged.
