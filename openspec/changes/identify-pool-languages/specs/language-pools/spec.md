<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Show registered labels in the pool overview

The saved pool overview SHALL show each member and default by its registered display label under LANG-01 and LANG-02.

#### Scenario: An analyst reviews a saved default

- **WHEN** a pool has Kibana Query Language as its default
- **THEN** the member list and default both display Kibana Query Language without requiring a hover

### Requirement: Identify failed automatic override clears

The sidebar SHALL identify the affected stash and language for each failed automatic override clear under LANG-04 §5.

#### Scenario: Several invalid overrides cannot be cleared

- **WHEN** automatic clears fail for named and unnamed stashes
- **THEN** each failure identifies the stash by name or fallback number and gives the affected language
- **AND** the invalidated overrides remain ineffective pending retry
