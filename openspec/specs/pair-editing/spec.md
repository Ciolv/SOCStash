<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Editing Specification

## Purpose

Let analysts correct captured fields without losing their investigation context or provenance.

## Requirements

### Requirement: Edit one field in the active stash

The sidebar SHALL support in-place editing of either field of a captured pair under `CAP-06 §1–2, §5, §9, §14–16`.
The editor SHALL be keyboard accessible and SHALL NOT affect the host page.

#### Scenario: Start and cancel an edit

- **WHEN** an analyst double-clicks a key or value, or invokes its keyboard-accessible edit action
- **THEN** only that field becomes editable and the other fields remain visible
- **AND** Escape restores the field's initial text and exits editing

#### Scenario: Save an edit

- **WHEN** an analyst presses Enter on a valid edit
- **THEN** the field is saved and editing ends without template substitution or manual reordering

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

### Requirement: Traverse editable fields

The editor SHALL implement `CAP-06 §3–5` for ordered, wrapping keyboard traversal without trapping focus.

#### Scenario: Traverse and wrap

- **WHEN** Tab or Shift+Tab is pressed on a valid edit
- **THEN** the application saves it and moves focus to the next or previous field in position order
- **AND** traversal wraps within the same stash

#### Scenario: Invalid traversal

- **WHEN** Tab or Shift+Tab is pressed on an invalid edit
- **THEN** editing and focus remain on that field with an inline error

### Requirement: Preserve durable pair identity and metadata

A committed edit SHALL comply with `CAP-06 §11–13` and remain visible across views and restarts.

#### Scenario: Save and reopen

- **WHEN** an edit commits and the sidebar is reopened or Firefox restarts
- **THEN** the edited text is visible with its original capture metadata, sequence, and position
- **AND** modification and stash activity times reflect the successful save

#### Scenario: Delete a duplicate being edited

- **WHEN** the analyst chooses Delete this pair in duplicate resolution
- **THEN** the existing pair remains unchanged and remaining display positions are recomputed under `CAP-07 §5`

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

### Requirement: Finish a draft when the sidebar closes

The extension SHALL resolve a changed field on sidebar teardown using the same validation as foreground edits.

#### Scenario: Close while typing

- **WHEN** the panel closes with an unsaved valid field
- **THEN** the background saves the field against the original pair before reopening shows the stash

#### Scenario: Rejected draft

- **WHEN** the field is invalid or conflicts with another edit during closure
- **THEN** the stored pair remains unchanged and reopening that window shows a notice

#### Scenario: Explicit resolution

- **WHEN** a draft is canceled or handed to a save command
- **THEN** disconnecting the editor does not submit that draft again

### Requirement: Access compact field actions

The sidebar SHALL display captured names and values together in compact responsive rows with an accessible menu.
The row SHALL preserve native text selection and editing actions, including keyboard access without hover.

#### Scenario: Open and dismiss the menu

- **WHEN** an analyst invokes a row's context menu, presses Shift+F10 on it or uses the row actions button
- **THEN** the menu offers copy actions, editing for editable fields and deletion under CAP-07
- **AND** opening the menu does not write to the clipboard
- **AND** Escape closes the menu and restores focus to the row or its action control

#### Scenario: Edit with the keyboard

- **WHEN** an analyst presses F2 on a focused editable field or selects its Edit action
- **THEN** the same inline editor used by double-click opens for that field
- **AND** the analyst can save or cancel without moving to another surface

#### Scenario: Narrow and wide rows

- **WHEN** the available width changes
- **THEN** the name and value stack at narrow widths and align side by side where space permits
- **AND** the row controls and editor fit the minimum sidebar width

#### Scenario: Correct evidence in place

- **WHEN** an analyst starts editing a name or value
- **THEN** the editor occupies the selected field's column and keeps its save and cancel actions inline where they fit
- **AND** opening the editor preserves the adjacent field's position and row height, including wrapped values
- **AND** feedback, duplicate prompts and space needed for accessible controls may expand the row
