<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The Firefox export currently decides when to prune stashes, resolve labels and advance group revisions.
Repeated browser queues and editor recovery logic make the order of writes harder to verify.

## What Changes

- Move the existing transaction rules into Core and exercise them with a controlled clock.
- Share browser queue, retention and resume validation and editor recovery code.

## Capabilities

The existing behaviour under STASH-06, STASH-07, STASH-10 and CAP-06 remains unchanged.

## Impact

Core and the Firefox adapter change internally. Storage formats and extension messages stay compatible.
