<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Application navigation

The sidebar SHALL open in the investigation workspace with a localized application menu for Preferences,
template management and managed sites. It SHALL preserve the active investigation across navigation.
The application menu SHALL follow sidebar action menu styling and keyboard navigation.

#### Scenario: Open a management shortcut

- **WHEN** an analyst selects a management shortcut
- **THEN** its preference page opens directly
- **AND** returning to the workspace keeps the same active stash unless it changed independently

#### Scenario: Navigate shortcuts

- **WHEN** an analyst opens the application menu
- **THEN** the first shortcut receives focus
- **AND** Up and Down move between shortcuts and wrap at either end
- **AND** each shortcut has a visible label and symbolic icon, with a separator before Preferences

#### Scenario: Dismiss the menu

- **WHEN** a keyboard user presses Escape inside the application menu
- **THEN** it closes and focus returns to its trigger
