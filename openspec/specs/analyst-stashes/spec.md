<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst Stashes Specification

## Purpose

Let analysts switch between independent investigations and resume the selected stash after a restart.

## Requirements

### Requirement: First use and creation establish one active stash

The application SHALL provide one profile-wide active stash. It SHALL initialize an empty stash on first use
and make each stash created from the sidebar active (`STASH-01 §1–4`, `STASH-03 §1–2`,
`STASH-04 §1–4, §6–7` within this slice).

#### Scenario: First capture without opening the sidebar

- **WHEN** an analyst uses capture on an enabled site in a profile with no stashes
- **THEN** the application provides an initial active stash without requiring sidebar interaction
- **AND** feedback identifies the created stash as active and a valid capture can be saved to it

#### Scenario: Create while a stash already exists

- **WHEN** an analyst chooses New stash
- **THEN** a distinct, empty, unnamed, unpinned stash with a zero capture counter becomes active without a dialog
- **AND** a brief confirmation identifies it by its displayed label
- **AND** an unexpired prior stash remains reachable and its contents are unchanged

#### Scenario: An expired stash was active

- **GIVEN** the persisted active stash has expired, even if another retained stash exists
- **WHEN** the extension next evaluates stash state
- **THEN** it commits the removal and a fresh empty active stash together
- **AND** the replacement has a new identity and number rather than selecting another existing stash
- **AND** the next valid manual or detected capture can save into the replacement without sidebar interaction
- **AND** normal active-stash creation feedback identifies the replacement without announcing expiry

### Requirement: Stash selection and captured data are durable

The application SHALL preserve stash identity, order of captured pairs, and slice metadata while switching.
It SHALL persist the stash data and active selection together without partial state
(`STASH-01 §2, §4, §6–7`, `STASH-02 §2–6`, `STASH-03 §3–5`).

#### Scenario: Resume two separate investigations after Firefox restart

- **WHEN** an analyst enables a supported synthetic site on Firefox ESR, captures a labeled value into A,
  creates and activates B, captures a different labeled value into B, and switches back to A
- **AND** Firefox restarts in the same profile
- **THEN** the sidebar shows A as active and A contains only its original pair
- **AND** selecting B shows only B's pair, with neither pair changed or renumbered
- **AND** reopening the view and restoring A do not update A's last activity

#### Scenario: Background interruption around a write

- **WHEN** the background is interrupted before or after a stash-state commit
- **THEN** an uncommitted write does not affect the recovered state
- **AND** a committed write survives even if its response was lost
- **AND** the recovered active selection resolves to an existing stash

### Requirement: Native sidebar reflects committed state

The Firefox sidebar SHALL allow inspection, creation, activation, renaming, pinning, removal, and pair copy without
reading the current page or owning stash state. It SHALL remain user-controlled and reflect the same committed
stash state in every window (`USE-01 §1–9, §11–14`, `STASH-01 §3, §5`, `STASH-03 §7`,
`BIND-02 §1–6, §9–10`
within this slice).

#### Scenario: Inspect and switch stashes without host access

- **WHEN** an analyst opens the sidebar on a site without access or with an empty allowlist
- **THEN** the flat stash list shows each stash's display label, pair count, last activity, and a visible and accessible
  active indicator, with pinned stashes first and the existing recency order within each set
- **AND** one action, available by keyboard, selects any listed stash
- **AND** Stashes is the first sidebar section, with the creation control grouped with its heading
- **AND** each stash's label and metadata are grouped in one row
- **AND** the active stash's own row shows either a clear empty state or numbered, selectable pairs in stored order
- **AND** inactive rows allow access to their pairs and removal actions without changing the active stash
- **AND** the included controls remain operable at Firefox's narrowest sidebar width

#### Scenario: Open and reopen views reflect the same state

- **WHEN** a capture, creation, switch, rename, pin change, expiry, deletion, clear, or undo commits
  while views are open or while one is closed
- **THEN** open views update without manual reload and a reopened view rehydrates from committed state
- **AND** the extension neither opens a closed sidebar to show feedback nor writes to the host page
  in response to sidebar interaction

#### Scenario: Switch between inline stash details

- **WHEN** an analyst activates another stash from the sidebar
- **THEN** the active indicator and inline contents reflect the newly active stash
- **AND** the previous stash retains its summary but no longer shows its contents
- **AND** the keyboard focus indicator remains distinct from the active indicator

#### Scenario: Copy from visible stash details without host access

- **WHEN** an analyst copies a visible pair while inspecting an active or inactive stash with an empty allowlist
- **THEN** the sidebar supports pair copy without requesting host access or changing the active stash

### Requirement: Distinguish stashes by optional names

The application SHALL use an optional name or a stable localized fallback label according to `STASH-06 §1–2, §8`.

#### Scenario: Preserve fallback labels for existing and newly created stashes

- **GIVEN** a profile saved before stash names were supported
- **WHEN** the profile reopens and the analyst creates a stash
- **THEN** existing stashes keep their original numbers and display labels
- **AND** the new stash receives the next unused number and remains usable without a name or naming prompt
- **AND** once assigned, a number is never reused even when the highest numbered stash is no longer present

#### Scenario: Reference a named stash consistently

- **WHEN** a rename is saved
- **THEN** the list, any visible stash header, and subsequent stash actions and confirmations use the committed name
- **AND** manual and detected capture feedback use the label of the stash that received or already contained the pair
- **AND** removing the name restores the stash's own fallback label in all those places

### Requirement: Rename a stash inline without changing its identity

The application SHALL support inline naming of any listed stash according to `STASH-06 §3–5, §7, §9`.

#### Scenario: Open and save the editor without activating the stash

- **WHEN** the analyst double-clicks an inactive stash's label or activates its explicit Rename control
- **THEN** focus moves to an inline editor for that stash without changing the active stash
- **AND** Enter saves a valid name, closes the editor, and returns focus to the same stash's controls
- **AND** the commit updates activity and leaves the stash number, pairs, capture counter, and pair order intact
- **AND** the new name is visible in other open sidebars and after restarting Firefox

#### Scenario: Validate a rename or restore the fallback label

- **WHEN** the analyst submits a rename
- **THEN** the application trims the name and allows it to match the name of another stash
- **AND** a blank result clears the name without changing the stash number
- **AND** an overlong name or one with an embedded line break is not saved and produces an inline error

#### Scenario: Cancel a rename

- **WHEN** the analyst presses Escape in the rename editor
- **THEN** the editor closes without committing its draft or recording activity
- **AND** focus returns to the same stash's controls and the committed label is shown

### Requirement: Resolve an interrupted rename safely

The application SHALL apply `STASH-06 §4, §6` and `CAP-06 §10, §17` when an editor loses focus
or another stash action interrupts it.

#### Scenario: Focus leaves the rename editor or the native sidebar closes

- **WHEN** the analyst leaves the rename editor without starting an interrupting stash action or closes the sidebar
- **THEN** the valid name is saved or the invalid text is reverted with a notice
- **AND** if the view was closed, it shows the result or any notice on reopening without opening automatically

#### Scenario: Another stash action interrupts a rename

- **WHEN** the analyst starts to create or switch stashes with a rename open
- **THEN** the action proceeds only after a valid rename commits
- **AND** an invalid rename remains editable and blocks the action with an error

#### Scenario: A pair edit is open when renaming begins

- **WHEN** the analyst starts a rename with a pair edit open
- **THEN** the pair draft is saved first if valid
- **AND** an unresolved draft blocks renaming without silently discarding the pair text

#### Scenario: A rename cannot commit

- **WHEN** storage rejects the rename or another view has already changed the target name
- **THEN** the extension does not report success or overwrite the newer label silently
- **AND** the analyst receives a notice and can recover the draft

### Requirement: Pin or unpin a stash

The application SHALL persist a reversible pin state per stash and reflect it in the sidebar under
`STASH-08 §1, §3–7`, `STASH-01 §3, §5–7`, and `USE-01 §11`.

#### Scenario: Keep an inactive investigation available

- **WHEN** an analyst uses the keyboard-accessible pin control on an inactive stash
- **THEN** the committed state is visible and accessible in the row, including at the minimum sidebar width
- **AND** the stash moves into the pinned set without becoming active or changing its pairs
- **AND** the state remains pinned across sidebar close and Firefox restart

#### Scenario: Unpin an older investigation

- **WHEN** an analyst unpins a stash that has outlasted the configured idle duration
- **THEN** its idle period starts at the unpin commit and the stash returns to the unpinned set
- **AND** no other stash's activity timestamp or pin state changes

#### Scenario: Clear a pinned stash

- **WHEN** an analyst confirms clear or deletes an individual pair from a pinned stash
- **THEN** the existing action remains available and does not change the pin state (`CAP-07 §15`)

### Requirement: Configure one idle duration

The application SHALL expose and persist the profile-wide duration under `STASH-07 §2, §4`.

#### Scenario: Update the retention setting

- **WHEN** the analyst saves a valid duration in the sidebar, even without site access
- **THEN** the new duration governs the next evaluation across all views and survives restart
- **AND** increasing it retains stashes still present within the new window but never resurrects a removed stash
- **AND** decreasing it removes newly overdue stashes at the next evaluation

#### Scenario: Reject invalid duration

- **WHEN** the analyst enters a fraction or a value outside the range in `STASH-07 §2`
- **THEN** the previous setting remains effective and the control shows an accessible validation message

### Requirement: Enforce retention before stash use

The application SHALL evaluate inactivity under `STASH-07 §1, §3, §5–12` and `STASH-08 §2`.
Apply the policy no later than the next extension interaction. Maintenance SHALL act only on extension
data and SHALL NOT create expiry notices or undo actions.

#### Scenario: Restart after an idle period

- **GIVEN** a profile contains an overdue legacy stash, an equally old pinned stash, and a stash at the idle boundary
- **WHEN** Firefox restarts and the sidebar is opened
- **THEN** the overdue unpinned stash is absent and its data is permanently removed
- **AND** the pinned stash and the stash exactly at the boundary survive that evaluation
- **AND** restoring a surviving active stash does not extend its lifetime

#### Scenario: Evict expired rows from a live sidebar

- **WHEN** a listed unpinned stash passes its deadline while a sidebar remains visible
- **THEN** its row and any stale editor, pending copy, or undo control for that stash are no longer usable
- **AND** an action from a stale row cannot recreate the stash, select a different target, or copy the expired data
- **AND** removing the row produces no expiry notice or host-page change

#### Scenario: Activity races the cutoff

- **WHEN** a stash command is evaluated against the current committed state
- **THEN** qualifying activity accepted before expiry and committed extends only that stash's deadline
- **AND** a targeted command evaluated after expiry cannot revive it
- **AND** viewing, copying, or merely restoring selection does not renew retention
