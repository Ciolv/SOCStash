<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Resolve structural and nearby field associations

The extension SHALL extend bounded discovery to declarative structural rules and nearby labels under
CAP-03 and CAP-04. The shipped profile list SHALL be empty for MVP.

#### Scenario: Nearby labels and terms

- **WHEN** a visible control or link follows an unbound label directly or through one wrapper level
  or a single definition follows a term
- **THEN** the pair is eligible with its current visible value unless a stronger association applies
- **AND** unrelated controls and multiple fields in a container are never combined into a pair

#### Scenario: Matching declarative selectors

- **WHEN** a matching URL rule supplies an unambiguous visible label and value
- **THEN** that association takes precedence over built-in detection for the field
- **AND** missing or invalid matches silently fall back to ordinary detection
