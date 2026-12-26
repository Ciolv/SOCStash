<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Template field completion

## ADDED Requirements

### Requirement: Complete retained fields explicitly

The query editor SHALL offer active-group field names for a nonempty prefix including exact matches.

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
