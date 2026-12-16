<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Editing Spec Delta

## MODIFIED Requirements

### Requirement: Handle interruptions without silent loss

The application SHALL handle focus loss and competing stash actions according to `CAP-06 §10, §17`.
For a field in the stash being deleted, explicit acceptance of the draft-loss warning serves as aborting
the edit under `CAP-06 §17` and `STASH-09 §5`.

#### Scenario: Focus leaves the editor

- **WHEN** focus leaves for a reason other than traversal or the target's whole-stash confirmation
- **THEN** a valid edit is saved, or invalid text is reverted with a notice

#### Scenario: Another stash action begins

- **WHEN** creation, selection, deletion, or renaming is initiated while editing, except deletion of the edited stash
- **THEN** a valid edit is saved before the action, or the action is blocked with an error
- **AND** an open edit is not silently discarded

#### Scenario: Delete the stash containing an open field edit

- **WHEN** an analyst invokes whole-stash deletion for the stash whose field the analyst is editing
- **THEN** confirmation warns that proceeding discards the unsaved edit and permits cancellation to return to it
- **AND** opening confirmation does not commit or discard the draft, even if it is valid
- **AND** the draft is discarded only if deletion commits, regardless of whether the draft was valid
- **AND** if the analyst cancels, or the deletion fails and the target still exists, the draft remains available

#### Scenario: Commit fails or a concurrent edit wins

- **WHEN** a save cannot commit or its underlying pair has changed or disappeared
- **THEN** the application does not report success or overwrite the newer state silently
- **AND** it informs the analyst and preserves recoverable draft text while the view remains open
