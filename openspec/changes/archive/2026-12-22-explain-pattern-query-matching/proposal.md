<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

CAP-01 patterns include the query string in matching. The add form explains shorthand
but leaves analysts to discover why extra query parameters can prevent a match.

## What Changes

Show a general query hint for explicit patterns without a trailing wildcard.
Use the typed pattern alone so the sidebar never needs to inspect a live tab for this advice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `firefox-site-activation` adds guidance to the managed site form.

## Impact

Firefox sidebar text, pattern guidance and tests change. The matching rules, permissions
and exact activation checks stay unchanged.
