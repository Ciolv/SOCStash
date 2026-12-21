<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

CAP-03 §7 covers rendered table fields. Current detection finds nearby labels and accessible names,
yet misses explicit HTML table associations even when the page identifies one header for one value.

## What Changes

- Recognize declared table relationships for plain and linked cell text under CAP-03 and CAP-04.
- Reject ambiguous relationships. Leave bare positional column guesses to future site profiles.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `detected-pair-capture` includes explicit HTML table semantics.

## Impact

Only Firefox discovery and its verification fixtures change. No extra access or persisted data is required.
