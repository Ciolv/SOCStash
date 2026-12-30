<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Developers currently publish into a Playwright directory and zip the output by hand.
The existing Firefox profile check relies on a separately installed copy, so it can miss packaging regressions.

## What Changes

- Share a C# command for creating the Firefox staging tree and unsigned ZIP.
- Default to a distinct development identity and require an explicit production choice.
- Exercise the development package in Firefox and document how to load it manually.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change covers tooling and verification. Product requirements and their status stay unchanged.

## Impact

Developer scripts, local Firefox integration checks, generated output paths and documentation change.
Signing, reviewer archives, publication and hosted workflows remain outside this change.
