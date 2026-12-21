<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Preserve live selected field content

Manual capture SHALL use selected live text and record its declared type under CAP-02 and CAP-05.

#### Scenario: Focused text control

- **WHEN** an analyst invokes manual capture on a selection within a text field
- **THEN** only the selected substring is offered, the key is blank and the value retains internal whitespace
- **AND** saving records any declared type without converting the value

#### Scenario: Mixed selection

- **WHEN** selected text surrounds a visible text control
- **THEN** its current content appears once in reading order in the single prompted value
- **AND** passwords, file inputs and hidden fields contribute no value

#### Scenario: Missing declaration

- **WHEN** the selection has no single declared type
- **THEN** the type category is unknown and the value remains a string
