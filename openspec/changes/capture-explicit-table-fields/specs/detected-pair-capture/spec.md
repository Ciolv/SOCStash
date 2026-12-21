<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Capture explicitly labelled result cells

Discovery SHALL honor unambiguous HTML table associations for visible cells under CAP-03 and CAP-04.

#### Scenario: Explicitly identified or scoped header

- **WHEN** a result cell explicitly names one header in its table or has one applicable row or column scope
- **THEN** the visible header and the current cell text form one candidate, including a linked value
- **AND** choosing it captures only that cell without navigating

#### Scenario: Missing or ambiguous association

- **WHEN** a table lacks an explicit association, has conflicting axes or assigns a header to several values
- **THEN** table detection offers no candidate for that ambiguous relationship
- **AND** a missing or ambiguous headers reference never falls back to a positional guess
