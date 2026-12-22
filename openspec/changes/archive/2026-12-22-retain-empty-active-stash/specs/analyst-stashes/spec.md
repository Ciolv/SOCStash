<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Enforce retention before stash use

The application SHALL evaluate inactivity under `STASH-07 §1, §3, §5–12` and `STASH-08 §2`.
Apply the policy no later than the next extension interaction. Maintenance SHALL act only on extension
data and SHALL NOT create expiry notices or undo actions.

#### Scenario: Restart after an idle period

- **GIVEN** a profile contains an overdue inactive legacy stash, an equally old pinned stash, and a stash at the idle boundary
- **WHEN** Firefox restarts and the sidebar is opened
- **THEN** the overdue unpinned stash is absent and its data is permanently removed
- **AND** the pinned stash and the stash exactly at the boundary survive that evaluation
- **AND** restoring a surviving active stash does not extend its lifetime

#### Scenario: Evict expired rows from a live sidebar

- **WHEN** a listed eligible stash passes its deadline while a sidebar remains visible
- **THEN** its row and any stale editor, pending copy, or undo control for that stash are no longer usable
- **AND** an action from a stale row cannot recreate the stash, select a different target, or copy the expired data
- **AND** removing the row produces no expiry notice or host-page change

#### Scenario: Activity races the cutoff

- **WHEN** a stash command is evaluated against the current committed state
- **THEN** qualifying activity accepted before expiry and committed extends only that stash's deadline
- **AND** a targeted command evaluated after expiry cannot revive it
- **AND** viewing, copying, or merely restoring selection does not renew retention

#### Scenario: An empty active stash survives idle time

- **WHEN** the active stash contains zero pairs, including after clearing the final pair
- **THEN** it SHALL keep its identity, number, activity time and metadata without a scheduled expiry
- **AND** the analyst may still delete it explicitly

#### Scenario: The exemption ends

- **WHEN** a capture populates the stash or the analyst activates another stash
- **THEN** the usual pin and inactivity rules apply at the next evaluation
- **AND** a capture starts a new idle period while switching away does not renew the previous stash
