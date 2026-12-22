<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Fit vertical group navigation beside stashes

For GRP-04 §6 and BIND-03 §7, Firefox SHALL show bottom-to-top group labels in columns beside
the stash list. The group region SHALL grow up to half the available width before scrolling
vertically as a single region.

#### Scenario: Another column fits

- **WHEN** the current column is full and another fits within the budget
- **THEN** the next group starts another column without scrolling

#### Scenario: A narrow sidebar with many groups

- **WHEN** the columns needed exceed half the available width
- **THEN** all groups remain keyboard accessible through one vertical scroll area
- **AND** the stash list stays beside the groups without horizontal scrolling
