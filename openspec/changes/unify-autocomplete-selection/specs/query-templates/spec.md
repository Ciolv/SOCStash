<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Complete retained fields explicitly

The query editor SHALL offer active-group field names for a nonempty prefix including exact matches.
The list SHALL use the sidebar menu appearance and distinguish the active choice from unselected rows.

#### Scenario: Explicit choice

- **WHEN** an analyst types `sou` and chooses `source.ip`
- **THEN** KQL and Lucene insert `source.ip : {{source.ip}}` and ES|QL inserts `source.ip == {{source.ip}}`
- **AND** existing comparison operators and placeholder delimiters are respected

#### Scenario: Free editing

- **WHEN** the analyst ignores or dismisses the suggestions
- **THEN** the source remains exactly as typed
- **AND** no captured values or unrelated groups are offered

#### Scenario: Complete a field on a wrapped query line

- **WHEN** a prefix has matches at a visible caret in a wrapped or scrolled query
- **THEN** a list SHALL open next to the caret without shifting the editor or covering the typed line
- **AND** it SHALL fit the sidebar, move above the line when needed and follow scrolling and resizing
- **AND** focus SHALL stay in the editor while Up and Down highlight a choice and Enter accepts it
- **AND** clicking a choice SHALL accept it, while Escape, moving the caret or leaving the editor dismisses the list

#### Scenario: Accept a hovered query field

- **WHEN** an analyst moves the mouse over a suggested field
- **THEN** only that field SHALL be highlighted and editor focus SHALL remain in Query source
- **AND** hovering alone SHALL leave the text unchanged
- **AND** Enter SHALL insert the same comparison or placeholder as clicking that field
- **AND** native Undo SHALL restore the text from before acceptance

#### Scenario: Change input method

- **WHEN** the analyst presses Down after hovering a field with a following match
- **THEN** the following match SHALL become the only highlighted choice
- **AND** moving the mouse to another match SHALL make that match the target of Enter
- **AND** a screen reader SHALL have the same active choice as the visible highlight

#### Scenario: Continue typing without a choice

- **WHEN** Enter is pressed before any match has been highlighted
- **THEN** the editor SHALL retain its normal Enter behavior without accepting a match
