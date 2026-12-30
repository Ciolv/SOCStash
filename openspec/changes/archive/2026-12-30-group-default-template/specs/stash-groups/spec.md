<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Optional default analysis template

Group settings SHALL allow zero or one default analysis template per configured URL group.
Eligible choices SHALL follow WF-02 scope for the group pattern and work without captured fields.
Unassigned SHALL have no default.

#### Scenario: Choose a template before capturing findings

- **WHEN** an analyst opens the default selector
- **THEN** allow Markdown, live metadata, dates and `{{notes}}`
- **AND** exclude templates requiring captured fields, including quoted keys and indexed occurrences

#### Scenario: Configure a group

- **WHEN** an analyst creates or edits a group
- **THEN** the form offers no default, eligible global templates and templates scoped to that pattern
- **AND** a new group starts without a default
- **AND** selecting or clearing a default takes effect only after a successful group save

#### Scenario: Unavailable default

- **WHEN** the saved name no longer identifies an eligible template
- **THEN** the group editor indicates that the reference is unavailable and allows clearing or replacing it
- **AND** the group behaves as if no default were configured

## MODIFIED Requirements

### Requirement: Transfer group settings

The extension SHALL export and validate versioned settings independently of managed sites.
Under GRP-03 §11, BIND-03 §8 and CAP-01 §10, validation SHALL distinguish a newer version and
identify the failing location when available.

#### Scenario: Transfer only group data

- **WHEN** an analyst exports groups
- **THEN** include group IDs, patterns, aliases, optional pool and default template references
- **AND** include only referenced pools and no analysis template bodies
- **AND** import only this data even from older settings exports, preserving unrelated preferences

#### Scenario: Invalid settings

- **WHEN** an imported file contains duplicate entries or an invalid alias
- **THEN** existing settings remain intact
- **AND** the error identifies the affected entry or field

#### Scenario: A file from a newer release

- **WHEN** the settings version exceeds the supported version
- **THEN** the sidebar explains that a newer version created the file and no settings are applied

#### Scenario: Transfer a group with a default

- **WHEN** a new group is imported with a default analysis template name
- **THEN** the saved reference is resolved against the eligible local library
- **AND** a group with no reference has no default
