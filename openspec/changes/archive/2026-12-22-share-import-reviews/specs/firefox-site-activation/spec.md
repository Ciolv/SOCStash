<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Confirm standalone site imports

Managed sites SHALL preview additions, skips, duplicates and activation under existing grants before saving.

#### Scenario: Preview and cancel

- **WHEN** an analyst selects a valid file then cancels the preview
- **THEN** no entries, permissions or registrations change

#### Scenario: Confirm an import

- **WHEN** an analyst confirms a current preview
- **THEN** merge the reviewed sites without requesting access and announce actual counts

#### Scenario: Changed outcome

- **WHEN** another edit or grant changes the reviewed outcome
- **THEN** refresh the preview and require confirmation again before writing
