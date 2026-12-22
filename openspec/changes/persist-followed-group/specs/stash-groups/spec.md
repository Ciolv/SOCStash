<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Navigate grouped stashes

The sidebar SHALL provide all, horizontal and vertical views ordered per GRP-02 and navigable per GRP-04.
Changes to settings SHALL persist and propagate between views.

#### Scenario: First use

- **WHEN** no patterns are configured
- **THEN** horizontal tabs show one ungrouped collection without creating patterns

#### Scenario: Switch groups

- **WHEN** the analyst chooses a tab with the keyboard
- **THEN** the visible stashes change without changing the capture target

#### Scenario: Active stash changes

- **WHEN** a new stash becomes active or the selected group disappears
- **THEN** the active group is selected and empty groups are absent from navigation

Under GRP-04 §4 and §12–13 the sidebar SHALL preserve the effective selection after following
an investigation or falling back from an empty group.

#### Scenario: An activation cycle while closed

- **WHEN** an analyst browses a different group, closes the sidebar and switches away and back
- **THEN** reopening shows the active investigation's group

#### Scenario: An empty group gains members again

- **WHEN** a selected group vanishes and later returns
- **THEN** its former selection stays cleared until another selection or follow event
