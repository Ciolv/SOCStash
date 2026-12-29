<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

SUB-01 and USE-01 already cover consistent evidence actions. A working command can still render as plain text
or lose keyboard access when a caller replaces a shared control or overrides its styles.

## What Changes

- Check compiled dependencies on shared controls and detect copied control markup and inline styling.
- Exercise accessible confirmations and compare menu and confirmation styling in Firefox.
- Document how to run and diagnose these checks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Tests cover existing sidebar-rendering and sub-stashes scenarios.

## Impact

Only developer guidance and tests change. Existing test runners execute the checks without new dependencies.
