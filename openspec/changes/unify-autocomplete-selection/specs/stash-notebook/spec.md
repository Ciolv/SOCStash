<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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

#### Scenario: Switch from keyboard to mouse over a capture

- **WHEN** a capture is highlighted with the arrow keys and the analyst moves the mouse over another capture
- **THEN** only the hovered capture SHALL be highlighted and focus SHALL stay in Notes
- **AND** Enter SHALL insert the same reference as clicking the hovered capture and dismiss the list
- **AND** a choice that no longer matches the current capture SHALL be rejected

#### Scenario: Renumber or remove evidence

- **WHEN** an earlier field is removed or a referenced key changes
- **THEN** the token reflects the new position and key while keeping the same sequence
- **AND** removal of that sequence leaves a missing reference until repaired or restored

#### Scenario: Enter overlapping values

- **WHEN** a complete token matches overlapping captured values
- **THEN** the longest complete match becomes a reference
- **AND** undo can recover the literal text

### Requirement: Complete special placeholders in Notes

Notes SHALL offer the live placeholders defined in WF-01 alongside captured fields at the caret.
The explicit capture picker SHALL continue to list only captures.

#### Scenario: Write notes before capturing evidence

- **WHEN** an analyst types `{{` in Notes with an empty stash
- **THEN** the list offers `stash.name`, `stash.url`, `alert.name`, `bookmarks`, `date`, `datetime` and `substash.names`
- **AND** the recursive placeholder `{{notes}}` is absent
- **AND** choosing a placeholder inserts the token without a position, preserving it for preview and copy
- **AND** missing optional metadata contributes an empty string

#### Scenario: Distinguish a live placeholder from a captured value

- **WHEN** an analyst types `{{NAME` and the second captured field has the key `stash.name`
- **THEN** matching captures appear in displayed order, followed by matching special placeholders
- **AND** filtering ignores case and matches any part of the name or key, never the captured value
- **AND** `{{stash.name}}` resolves the current display name while `{{stash.name#2}}` tracks the original capture

#### Scenario: Complete a token with closing braces

- **WHEN** an analyst chooses a capture or special placeholder with the caret immediately before `}}`
- **THEN** the insertion reuses those braces and preserves the following text and reference bindings

#### Scenario: Insert a section name

- **WHEN** an analyst chooses a section for `{{substash.name}}` in Notes
- **THEN** the reference tracks its identity through rename, reordering and expansion in analysis templates
- **AND** deletion warns and leaves a missing binding until repaired or restored, even if a name is reused

#### Scenario: Accept a live placeholder by hovering

- **WHEN** an analyst types `{{` and moves the mouse over `{{stash.url}}`
- **THEN** the list SHALL use the sidebar menu surface and show the token separately from its description
- **AND** descriptions SHALL wrap within the available width
- **AND** only the hovered option SHALL be active, with no change to the text until acceptance
- **AND** Enter SHALL insert `{{stash.url}}`, close the list and keep focus in Notes
