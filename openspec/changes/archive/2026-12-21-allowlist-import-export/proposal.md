<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts setting up another Firefox profile must re-enter every managed site by hand.
[Coverage](../../../../docs/reference/requirement-coverage.md#firefox-site-activation) identifies
`CAP-01 §9–12` as an unmet MVP requirement that can build on the existing site controls and permission checks.

## What Changes

- Add local JSON export and import to the sidebar's managed sites section under
  [CAP-01 §8–14](../../../../docs/reference/requirements.md#cap-01-activation-on-configured-sites).
- Reject malformed or incompatible documents before making changes. Merge valid patterns into existing settings
  and report imported, skipped and duplicate counts.
- Keep host access under Firefox control. Preserve inactive entries and the existing explicit access recovery flow.
- Exclude investigation data, unrelated settings, grant transfer, replacement imports and changes to activation scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `firefox-site-activation` gains a versioned file contract and permission-aware merge behavior for managed sites.

## Impact

The change touches Firefox sidebar controls and localization, the activation coordinator, packaged schema assets,
adapter and browser tests, and setup documentation. The existing site settings format remains in place.
No additional Firefox permissions, network services or stash migrations are needed.
