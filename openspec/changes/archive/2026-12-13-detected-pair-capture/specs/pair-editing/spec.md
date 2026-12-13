<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Validate edits before committing

The application SHALL enforce `CAP-06 §6–8` for edited fields and SHALL NOT persist invalid or duplicate changes.

#### Scenario: Invalid key or value

- **WHEN** an edit violates the referenced key or value rules
- **THEN** an inline error identifies the field and the entered text remains available for correction
- **AND** Enter and traversal do not commit it

#### Scenario: Duplicate within the same stash

- **WHEN** a save would duplicate another pair in the same stash
- **THEN** a prompt offers exactly Discard change and Delete this pair
- **AND** discarding restores the edited field, while deletion removes only the edited pair
- **AND** duplicate-resolution deletion is final and offers no undo
- **AND** an identical pair in another stash does not block saving

#### Scenario: Edited key with internal spaces

- **WHEN** an analyst saves a valid edited key with internal spaces
- **THEN** the key is saved with its internal spaces preserved after trimming
