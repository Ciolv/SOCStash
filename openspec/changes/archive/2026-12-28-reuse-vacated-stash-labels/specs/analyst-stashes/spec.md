<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Distinguish stashes by optional names

The application SHALL use an optional name or a stable localized fallback label according to `STASH-06 §1–2, §8`.

#### Scenario: Preserve fallback labels for existing and newly created stashes

- **GIVEN** a profile saved before stash names were supported
- **WHEN** the profile reopens and the analyst creates a stash
- **THEN** existing stashes keep their original numbers and display labels
- **AND** a new stash gets a permanent internal creation number and a separate fallback label without a prompt
- **AND** the fallback starts one above the highest surviving fallback, including those reserved by named stashes

#### Scenario: An interior gap remains

- **GIVEN** stashes 1, 2 and 3
- **WHEN** stash 1 is deleted and the analyst creates a new stash
- **THEN** its fallback is Stash 4

#### Scenario: Expiry leaves no survivors

- **GIVEN** stashes 1 through 15 have expired and active stash 16 holds a captured pair
- **WHEN** stash 16 expires
- **THEN** the replacement receives Stash 1 and a new identity
- **AND** capture feedback uses the new label

#### Scenario: Reference a named stash consistently

- **WHEN** a rename is saved
- **THEN** the list, any visible stash header, and subsequent stash actions and confirmations use the committed name
- **AND** manual and detected capture feedback use the label of the stash that received or already contained the pair
- **AND** removing the name restores the stash's own fallback label in all those places

### Requirement: Preserve one active stash when deleting

The application SHALL commit whole-stash deletion and the active selection as one change under
`STASH-09 §3` and `STASH-03 §1–2, §4–5`, without reusing previously assigned internal creation numbers
(`STASH-06 §2`).

#### Scenario: Delete the active stash

- **WHEN** the analyst confirms deletion of the active stash, whether or not other stashes remain
- **THEN** the deletion and a new empty, unnamed, unpinned active stash commit together
- **AND** the replacement has a new identity, a fallback based on the survivors, and a zero capture counter
- **AND** normal active-stash creation feedback identifies the replacement and the next valid capture targets it

#### Scenario: Remove the highest numbers

- **GIVEN** stashes 1, 2 and 3 with stash 3 active
- **WHEN** stash 2 is deleted and then stash 3 is deleted
- **THEN** the new active stash is labelled Stash 2 and the first stash retains Stash 1

#### Scenario: Reopen after a commit or interruption

- **WHEN** the sidebar reopens or Firefox restarts after deletion was attempted
- **THEN** an aborted write leaves the target and prior active selection intact
- **AND** a committed deletion remains final and the committed active pointer resolves to an existing stash

### Requirement: Keep unnamed labels distinct from custom names

For STASH-06 §2 and §5, the application SHALL preserve custom names, including duplicates, and
allocate a fresh localized fallback above all current fallback numbers when an unnamed label conflicts.
The replacement SHALL persist independently of the original creation number and stash identity.

#### Scenario: An analyst claims an existing fallback

- **WHEN** an analyst names a stash after another stash's fallback
- **THEN** the unnamed stash receives the next available fallback across the panel, offers and capture feedback
- **AND** removing the custom name does not revert the new allocation

#### Scenario: A reserved name appears during creation or restoration

- **WHEN** a new, newly unnamed or restored stash would show a label already used by a custom name
- **THEN** its fallback skips every occupied label without changing stored names or pair order
