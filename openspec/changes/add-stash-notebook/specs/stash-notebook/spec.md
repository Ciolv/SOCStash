<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Purpose

Record findings alongside investigation evidence and preserve a verifiable connection to each captured field.

## ADDED Requirements

### Requirement: Edit one notebook per stash

Each stash SHALL own one automatically saved Markdown notebook under WF-01.
Saved content changes SHALL count as activity. Undo and redo SHALL remain local to the edit session.

#### Scenario: Open and collapse Notes

- **WHEN** a stash opens
- **THEN** Notes starts expanded directly below Analysis templates
- **AND** preview and copy appear at the right of the heading while expanded
- **AND** editing offers undo, redo, captured-value insertion and save status at narrow sidebar widths
- **AND** the analyst can collapse and reopen Notes by keyboard without losing the saved text

#### Scenario: Return after switching stashes

- **WHEN** an analyst edits a notebook, switches to another stash and returns
- **THEN** the committed source belongs only to the initial stash
- **AND** editor history does not survive reopening

### Requirement: Reference captured evidence

Picker, autocomplete after `{{` and automatic exact value recognition SHALL insert source
references by key and visible position. Internally each binding SHALL track capture sequence.

#### Scenario: Choose evidence at the caret

- **WHEN** an analyst types `{{` in Notes with matching captures
- **THEN** the matching positions, keys and values SHALL appear next to the caret without moving the editor
- **AND** the list SHALL fit the sidebar, follow wrapping and scrolling, and open above the line when needed
- **AND** Up and Down followed by Enter or a click SHALL insert the chosen reference with focus in Notes
- **AND** Escape, moving the caret or leaving Notes SHALL dismiss the suggestions without inserting a reference
- **AND** the explicit insertion picker SHALL remain available inline without typing

#### Scenario: Renumber or remove evidence

- **WHEN** an earlier field is removed or a referenced key changes
- **THEN** the token reflects the new position and key while keeping the same sequence
- **AND** removal of that sequence leaves a missing reference until repaired or restored

#### Scenario: Enter overlapping values

- **WHEN** a complete token matches overlapping captured values
- **THEN** the longest complete match becomes a reference
- **AND** undo can recover the literal text

### Requirement: Resolve output safely

Preview and copy SHALL resolve references with current values without executing markup or fetching resources.

#### Scenario: Preview and copy untrusted evidence

- **WHEN** a captured value contains HTML
- **THEN** preview shows the value as text and clipboard output includes the original value
- **AND** an unresolved reference prevents a misleading copy
