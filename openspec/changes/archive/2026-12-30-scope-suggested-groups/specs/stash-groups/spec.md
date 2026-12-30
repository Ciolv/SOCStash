<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Suggest groups when adding a group

The sidebar SHALL offer saved URL suggestions only while adding a new group.

#### Scenario: Choose how to create groups

- **WHEN** an analyst chooses Add group
- **THEN** the analyst can request host suggestions without filling in a manual pattern
- **AND** confirming selected hosts returns to the list with focus on Add group

#### Scenario: Cancel a preview

- **WHEN** an analyst cancels after selecting hosts
- **THEN** no groups are created and the preview and choices are cleared
- **AND** the list and Edit group view omit the suggestion controls
