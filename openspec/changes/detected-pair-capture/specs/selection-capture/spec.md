<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Explicit selection opens one manual prompt

The extension SHALL provide an extension-owned selection-anchored prompt for deliberate capture of ordinary
rendered text under `CAP-02 §1–8, §11` and the keyboard alternate in `CAP-02`.

#### Scenario: Deliberate selection spans rendered text elements

- **WHEN** an analyst starts a selection with Ctrl held, or presses Ctrl+Shift+X on a live selection
- **THEN** one prompt shows a single-line preview of the entire selection, truncated for display as needed
- **AND** the analyst supplies the key without suggestions or a prefilled value for the key
- **AND** releasing the modifier before finishing the gesture does not cancel capture

#### Scenario: Ordinary or blank selection

- **WHEN** a gesture starts without the capture modifier and no keyboard capture is invoked, or the selected
  text trims to empty
- **THEN** no capture prompt opens and nothing is saved

#### Scenario: Invalid or dismissed draft

- **WHEN** the trimmed value exceeds the `CAP-02 §5` limit or the key fails `CAP-02 §7`
- **THEN** the prompt stays open with inline feedback and saving is blocked without truncating the value
- **AND** Escape or outside dismissal discards the draft with no write and returns focus appropriately

#### Scenario: Key with internal spaces

- **WHEN** an analyst enters a valid field name with internal spaces
- **THEN** the name is accepted and saved with internal spaces preserved after trimming
