<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Select text in accessible shadow trees

Under CAP-02 the extension SHALL support manual selections exposed inside open shadow trees.

#### Scenario: Focused control in an open tree

- **WHEN** a selected text field lives in nested open roots
- **THEN** the prompt uses its selected live substring and declaration
- **AND** cancellation returns focus to the field

#### Scenario: Inaccessible selection

- **WHEN** a range is under a closed root or the selected field is a password
- **THEN** no manual capture prompt opens
