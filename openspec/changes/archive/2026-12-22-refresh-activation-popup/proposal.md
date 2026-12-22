<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The toolbar already activates the current site under `CAP-01 §7–8` and `BIND-01 §1–3`.
Its plain controls diverge from the sidebar and a missing translation can leave the sidebar action blank.

## What Changes

- Group the site pattern and primary action in a compact popup that shares sidebar appearance.
- Keep a visible, keyboard-accessible sidebar shortcut and announce activation results.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `firefox-site-activation` adds a presentation and accessibility contract for the toolbar.

## Impact

Firefox popup markup, styles, localization and browser tests change. Site matching and permissions stay unchanged.
