<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Preserve a deliberate manual draft

Firefox SHALL preserve the full selection under CAP-02 §1–6 and recover an unsent draft only
after renewed document authorization under CAP-01 §13–14.

#### Scenario: Selection across ranges

- **WHEN** a selection includes multiple ranges with live controls
- **THEN** a single prompt combines their text in document order without inserting unselected content

#### Scenario: Modifier drag in a text control

- **WHEN** the analyst starts a drag in a text field with Ctrl held and selects a substring
- **THEN** the prompt offers the selected live text even if the document selection is collapsed

#### Scenario: Brief background interruption

- **WHEN** an unsent prompt loses its background connection
- **THEN** the prompt closes and can return with the same draft after authorization within five seconds
- **AND** withdrawal of access, another disconnect or intervening user input discards recovery
- **AND** a pending save is never replayed
