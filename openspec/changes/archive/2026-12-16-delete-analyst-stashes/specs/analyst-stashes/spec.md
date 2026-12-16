<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst Stashes Spec Delta

## ADDED Requirements

### Requirement: Confirm permanent deletion of one stash

The Firefox sidebar SHALL support whole-stash deletion under [STASH-09], distinct from clearing pairs under
`CAP-07`, without host access or effects on the host page (`USE-01 §2–3, §9, §11`).

#### Scenario: Confirm deletion of an inactive stash

- **WHEN** an analyst invokes Delete stash for an inactive stash, including when it is pinned or empty
- **THEN** a keyboard-operable confirmation identifies its displayed label and pair count and states that deletion
  cannot be undone
- **AND** focus starts on Cancel, and the destructive action is distinguishable without relying on color alone
- **AND** confirming removes the stash, its pairs, and its metadata without offering undo
- **AND** the active selection and all surviving stash data and activity timestamps are unchanged by deletion

#### Scenario: Cancel deletion

- **WHEN** an analyst declines confirmation using Cancel or Escape
- **THEN** no deletion or draft discard occurs and focus returns to the initiating control or preserved editor

#### Scenario: Confirmation no longer matches committed data

- **WHEN** the target is gone, its name, pairs, pin state, or active status changed since confirmation was shown,
  or the deletion cannot commit
- **THEN** the request does not delete a stash or report success and the sidebar gives accessible feedback
- **AND** deleting a changed target requires fresh confirmation of its current state

### Requirement: Preserve one active stash when deleting

The application SHALL commit whole-stash deletion and the active selection as one change under
`STASH-09 §3` and `STASH-03 §1–2, §4–5`, without reusing previously assigned stash numbers
(`STASH-06 §2`).

#### Scenario: Delete the active stash

- **WHEN** the analyst confirms deletion of the active stash, whether or not other stashes remain
- **THEN** the deletion and a new empty, unnamed, unpinned active stash commit together
- **AND** the replacement has a new identity, the next unused number, and a zero capture counter
- **AND** normal active-stash creation feedback identifies the replacement and the next valid capture targets it

#### Scenario: Reopen after a commit or interruption

- **WHEN** the sidebar reopens or Firefox restarts after deletion was attempted
- **THEN** an aborted write leaves the target and prior active selection intact
- **AND** a committed deletion remains final and the committed active pointer resolves to an existing stash

### Requirement: Remove deleted stash controls from open sidebars

Open Firefox sidebars SHALL reflect committed whole-stash deletion under `USE-01 §4–8, §11` without opening a
closed sidebar.

#### Scenario: Another sidebar has controls for the deleted stash

- **WHEN** deletion commits while another sidebar is inspecting or editing the target
- **THEN** that view removes the row and its transient controls, including pending pair undo and copy
- **AND** those controls cannot restore, copy, or mutate the deleted stash
- **AND** focus inside the removed UI returns to a surviving sidebar control and unrelated controls remain usable

[STASH-09]: ../../../../../../docs/reference/requirements.md#stash-09-deleting-a-stash
