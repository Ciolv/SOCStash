<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Check Firefox styles

## Why

Unused Bootstrap selectors reference a missing token, and several controls duplicate colours.
Protect USE-01 and the shared design across sidebar and popup styles.

## What Changes

Check extension CSS with Stylelint and verify token references against each page's loaded styles.
Retire unused scaffolding and centralize the existing theme colours.

## Capabilities

No requirement changes.

## Impact

Developer tooling and CSS maintenance. Preserve UI behaviour and data.
