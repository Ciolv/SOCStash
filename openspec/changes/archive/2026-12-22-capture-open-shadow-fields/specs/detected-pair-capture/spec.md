<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Resolve visible fields inside open shadow trees

Discovery SHALL include open shadow trees within the same CAP-03 scan limits and document permissions.

#### Scenario: Root-local labels

- **WHEN** a page and an open shadow tree reuse the same label ID
- **THEN** the shadow field uses its own visible label and current value for CAP-04 capture
- **AND** hidden hosts, closed roots and extension surfaces contribute no candidates

#### Scenario: Field changes during highlighting

- **WHEN** the contents of a discovered open root change while Ctrl is held
- **THEN** highlights refresh and stop with the existing document listeners
