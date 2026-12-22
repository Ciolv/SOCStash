<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Explicit URL groups

The sidebar SHALL derive membership from creation URLs using activation pattern semantics and GRP-02 precedence.
Settings SHALL support explicit creation, editing and removal, optional bootstrap and aliases per GRP-03.

#### Scenario: Explicit settings

- **WHEN** an analyst previews distinct existing hosts and confirms a subset
- **THEN** only the selected patterns are added and the allowlist is unchanged

#### Scenario: Conflicts

- **WHEN** a canonical entry duplicates an existing one
- **THEN** the conflicting group is identified and no duplicate is saved

#### Scenario: Overlapping patterns

- **WHEN** a stash URL matches a domain and a specific matching tenant
- **THEN** it appears only under the most specific match
- **AND** removing that match reveals the broader one without changing the stash

#### Scenario: Ambiguous names

- **WHEN** two groups share a trimmed alias
- **THEN** both display their patterns alongside it

#### Scenario: Overlapping host suggestions

- **WHEN** an analyst checks or unchecks a suggested host under GRP-02 §15
- **THEN** selected counts SHALL match the resulting membership under GRP-02 §5 for the same data
- **AND** each unchecked count SHALL show the membership if added to the selection
- **AND** the preview SHALL leave saved groups unchanged until confirmation
