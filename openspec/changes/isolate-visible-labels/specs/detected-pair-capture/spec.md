<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Separate visible captions from nested values

Under CAP-03 §3–5 and CAP-04 §3, candidate keys SHALL exclude nested controls and hidden caption text.

#### Scenario: Nested field with a visible caption

- **WHEN** a label contains visible caption text and a control with multiple options or a displayed result
- **THEN** the key uses only the caption while the value comes from the current control

#### Scenario: Invisible caption

- **WHEN** excluding controls and hidden or fully transparent text leaves the caption empty
- **THEN** detection offers no candidate for that label
