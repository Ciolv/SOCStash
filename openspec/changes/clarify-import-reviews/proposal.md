<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

PREF-01 already preserves an existing group, but the review can label a discarded alias as kept.
Full imports also discard LANG-03 conflict details that Groups displays for duplicate pools.

## What Changes

- Identify retained groups by their saved alias and pattern in both reviews.
- Show the repeated pool ID or name and both file positions alongside the full Preferences error path.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sidebar-preferences` specifies consistent group and pool feedback across imports.

## Impact

The shared group planner, full Preferences validation response, localized sidebar errors and regression tests change.
File formats and merge decisions stay the same.
