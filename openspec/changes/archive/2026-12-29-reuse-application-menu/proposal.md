<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Reuse the sidebar action menu for application shortcuts

## Why

The application menu has its own styling and requires Tab to reach the first action.
It diverges from the shared control used for sections and captured fields.

## What Changes

- Reuse the shared menu, action rows, separator and keyboard navigation.
- Match the Capture assistance title to the other preference pages. Keep the category icon in navigation.
- Keep existing shortcuts, destinations and localized labels.
- Exercise keyboard focus, appearance, resizing and navigation with Firefox fixtures.

## Capabilities

### New Capabilities

### Modified Capabilities

- `sidebar-preferences` modifies application navigation to provide immediate focus and arrow navigation.

## Impact

The common menu and the Firefox home page support access to the workspace and settings
under USE-01 and PREF-01. No changes to permissions, stored preferences or investigation data.
