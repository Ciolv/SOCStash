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
