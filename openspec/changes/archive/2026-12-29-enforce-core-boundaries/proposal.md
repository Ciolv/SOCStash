<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Enforce Core boundaries

## Why

ADR 0001 gives hosts control over time and infrastructure. Two Notes paths still read the machine clock in Core.

## What Changes

Pass local time into Notes and report resolution. Check direct host API usage, transaction ownership and the visibility
of implementation types. Verify formatting in CI.

## Capabilities

No specification changes. Preserve WF-01 and WF-02 behaviour, including the local date and offset.

## Impact

Core build rules, Firefox callers, tests and contributor documentation. No storage, UI or protocol change.
