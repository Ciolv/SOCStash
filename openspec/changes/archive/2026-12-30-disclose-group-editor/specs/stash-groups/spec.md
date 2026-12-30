<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Open the group editor on demand

Stash groups SHALL show the editor only after an analyst chooses Add group or Edit group.

#### Scenario: Browse and add

- **WHEN** an analyst opens Stash groups without a draft
- **THEN** the list offers Add group without showing a form, even when empty
- **AND** choosing Add group opens a blank draft with focus on the pattern

#### Scenario: Edit and cancel

- **WHEN** an analyst chooses Edit group
- **THEN** the editor opens with the saved settings and focus on the pattern
- **AND** cancelling either kind of draft restores the list and trigger focus without saving

#### Scenario: Save a draft

- **WHEN** an analyst submits the group editor
- **THEN** a successful save restores the list and trigger focus
- **AND** a failed save keeps the draft open for correction
