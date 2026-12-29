<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Consistent evidence controls

Evidence actions SHALL follow shared sidebar menu, choice and destructive confirmation conventions.

#### Scenario: Confirm removal safely

- **WHEN** an analyst opens the deletion dialog for a section or parent fields
- **THEN** Cancel receives focus and the destructive action has the sidebar danger treatment
- **AND** moving fields to the parent, when available, is a distinct non-destructive button

#### Scenario: Choose evidence destinations

- **WHEN** an analyst moves, links or relinks a field or restores a section
- **THEN** each available choice is a keyboard-accessible button with an icon and label
- **AND** field actions identify the field using the same summary as field details

#### Scenario: Open field actions

- **WHEN** an analyst opens the captured field action menu
- **THEN** it uses the shared menu layout, icons and destructive action styling
