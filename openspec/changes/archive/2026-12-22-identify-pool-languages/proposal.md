<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The pool editor shows registered labels, but the overview abbreviates Kibana Query Language.
Failed automatic clears already retry, yet the generic save error leaves the affected stash and language unclear.

## What Changes

- Show registered member and default labels in the pool overview under LANG-01 §1 and LANG-02 §2.
- Identify each failed automatic clear under LANG-04 §5 while keeping its retry behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `language-pools` covers the saved labels and failure notices.

## Impact

Firefox stash panel, English messages, language reconciliation and regression tests.
Stored IDs and settings files remain compatible.
