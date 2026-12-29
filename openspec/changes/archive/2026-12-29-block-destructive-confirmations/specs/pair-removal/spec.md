<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Confirm clear all

The sidebar SHALL require modal confirmation before clearing for any visible stash under `CAP-07 §4, §12–16`.

#### Scenario: Confirm clearing

- **WHEN** the analyst requests clear all
- **THEN** confirmation names the stash and current pair count and provides a destructively styled action
- **AND** confirmation warns about affected notebook references collectively
- **AND** confirmation durably removes all pairs and offers Undo only for grouped clearing
- **AND** the stash, its identity, pin state, and capture counter remain unchanged
- **AND** its activity time is updated

#### Scenario: Cancel or fail clearing

- **WHEN** the analyst cancels, or the operation fails or the confirmed state has changed
- **THEN** no unconfirmed clear is reported and any failure is communicated

#### Scenario: Clear a grouped stash

- **WHEN** the stash has sections
- **THEN** ask whether to retain or remove the section structure, with cancellation and affected reference warnings
