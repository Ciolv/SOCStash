<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Refine the Firefox sidebar layout

## Why

Site management currently dominates the sidebar, and the active stash's pairs render after all stash rows.
That makes site controls look disconnected from their URLs and can make pairs appear to belong to another stash.

## What Changes

- Put Stashes first. Group each stash's label, active indicator, pair count, and last activity.
- Show the active stash's pairs or empty state inside its own row. Preserve one-action stash switching.
- Keep Managed sites in the sidebar as a compact, separate section. Group each URL pattern with its status and actions.
- Preserve selectable text, keyboard access, and usable narrow-width layout.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Associate the active contents with their stash and make Stashes the first sidebar section.
- `firefox-site-activation`: Group the existing management controls and show each entry's status and actions together.

## Impact

The existing Firefox sidebar components, localized strings, styles, and sidebar tests are affected.
The current sidebar already supports site management and persistent stash selection and capture.
The [coverage record](../../../../docs/reference/requirement-coverage.md) describes those delivered slices.
This proposal addresses presentation only and does not complete their broader requirements.

A separate settings page, domain-based stash grouping, inactive-stash previews, and changes to capture,
storage, or site authorization are out of scope.
