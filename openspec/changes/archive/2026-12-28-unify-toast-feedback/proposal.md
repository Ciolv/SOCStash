<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Keep feedback on the initiating surface

## Why

Capture confirmation currently covers the next field. Sidebar feedback varies by action.
CAP-07 already defines how deletion messages stack and expire.

## What Changes

- Apply the CAP-07 stack behaviour to transient feedback, including CAP-02 and CAP-04.
- Let analysts choose a website corner in Preferences and include it in PREF-01 transfers.
- Keep inline corrections and decisions available without a deadline.

## Capabilities

### New Capabilities

- `toast-feedback` defines notification delivery and the shared interaction rules.

### Modified Capabilities

None. Existing feature-specific outcomes and Undo restrictions still apply.

## Impact

Firefox page instrumentation, shared Razor controls, settings, documentation and tests.
No additional permissions or services.
