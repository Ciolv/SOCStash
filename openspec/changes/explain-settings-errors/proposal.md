<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Settings review already rejects invalid files, but GRP-03 §11 and BIND-03 §8 refer to CAP-01 §10.
The generic rejection hides whether an upgrade or a correction is needed.

## What Changes

Show a distinct message for a newer settings version and a location for structural failures.
Keep legacy version 1 input and pool reconciliation rules.

## Capabilities

### Modified Capabilities

- `stash-groups` identifies where settings validation failed before review.

## Impact

Firefox settings validation, sidebar messages and tests change. Storage and exported files stay compatible.
