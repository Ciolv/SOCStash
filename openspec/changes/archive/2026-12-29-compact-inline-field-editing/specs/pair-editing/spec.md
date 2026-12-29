<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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
