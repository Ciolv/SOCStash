<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Removal Specification

## Purpose

Allow analysts to remove captured data deliberately while retaining a short recovery window for individual mistakes.

## Requirements

### Requirement: Delete one pair immediately

The sidebar SHALL support immediate single-pair deletion for any visible stash under `CAP-07 §1–2, §13–16`
except for referenced pairs under WF-01. It SHALL preserve the affected controls in `USE-01 §3, §11`.
It SHALL NOT offer multi-select deletion.

#### Scenario: Delete a focused pair

- **WHEN** an analyst invokes delete on a pair, including with Delete while the pair is focused
- **THEN** an unreferenced pair is durably removed without confirmation and its own undo toast appears
- **AND** remaining positions are contiguous, their relative order and capture sequences are unchanged
- **AND** the capture counter remains unchanged and stash activity is updated

#### Scenario: Remove a referenced field

- **WHEN** removing a field would break a notebook reference
- **THEN** the analyst must confirm the warning before committing the removal
- **AND** the warning identifies the field by key and displayed position, including during duplicate resolution
- **AND** only a warning for another stash names the owner

#### Scenario: Delete during editing

- **WHEN** deletion begins while an edit is open
- **THEN** the edit is resolved according to `CAP-06 §17` before deletion proceeds

#### Scenario: Delete cannot commit

- **WHEN** the pair has changed or disappeared, or the storage operation fails
- **THEN** the view reports the failure and does not claim deletion or offer a misleading undo

### Requirement: Restore a deleted pair

Each single deletion SHALL have an independent transient undo under `CAP-07 §2–3, §5, §11`.
The chosen restoration order is capture sequence, with displayed positions recomputed.

#### Scenario: Replace a referenced duplicate on undo

- **WHEN** restoring a pair would remove a referenced duplicate
- **THEN** warn about the current duplicate by key and displayed position before replacement
- **AND** keep the duplicate reference unresolved if confirmed

#### Scenario: Undo deletions out of order

- **WHEN** multiple pairs are deleted and their undo actions are invoked in any order
- **THEN** each action restores only its own pair and its original sequence and metadata
- **AND** all current pairs are ordered by sequence and assigned contiguous positions
- **AND** the capture counter is not decremented or reused

#### Scenario: An identical pair was captured again

- **WHEN** an identical key and value have been captured into the same stash after deletion
- **AND** the analyst undoes the original deletion
- **THEN** the original pair replaces the newer duplicate atomically, retaining its original sequence and metadata
- **AND** positions are recomputed by sequence and the capture counter remains unchanged

#### Scenario: An older pair was edited to match

- **WHEN** an older pair in the same stash has been edited to match the deleted pair
- **AND** the analyst undoes the deletion
- **THEN** the original deleted pair replaces the older duplicate atomically
- **AND** positions are recomputed by sequence and the capture counter remains unchanged

#### Scenario: Undo expires or the view closes

- **WHEN** the toast expires, is dismissed, or its sidebar is closed, reloaded, or navigated away
- **THEN** its undo is no longer available and the committed deletion remains

#### Scenario: Undo cannot commit

- **WHEN** the restore operation cannot commit or its destination is no longer valid
- **THEN** the analyst is informed and the view does not report a successful restoration

### Requirement: Manage deletion toasts

The sidebar SHALL provide independent, accessible toast controls and timing under `CAP-07 §6–11`.

#### Scenario: Multiple pending deletions

- **WHEN** multiple deletion toasts are pending
- **THEN** they stack newest first without overlap or covering primary actions
- **AND** at most five are fully visible and further toasts form a layered collapsed stack
- **AND** the collapsed area opens a scrollable list with a collapse control

#### Scenario: Pause and dismiss

- **WHEN** the pointer hovers any toast or the expanded list is open
- **THEN** all toast timers pause and reset to a full approximately five seconds on resumption
- **AND** individual dismissal or dismissing all forfeits only the corresponding undo actions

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
