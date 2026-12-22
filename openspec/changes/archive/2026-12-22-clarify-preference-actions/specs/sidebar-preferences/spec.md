<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Readable management records and actions

Preferences SHALL explicitly label the relationships between language pools and stash groups.
Actions SHALL remain recognizable without hovering, with localized accessible names and visible focus.

#### Scenario: Inspect pool and group settings

- **WHEN** an analyst reviews saved pools and groups
- **THEN** a pool distinguishes its languages, default language and assigned groups
- **AND** a group identifies its URL pattern and language pool
- **AND** editing and removal controls are visually distinct from record text

#### Scenario: Manage site access

- **WHEN** an analyst views managed sites
- **THEN** the site pattern, textual status and actions share a row when space permits
- **AND** long patterns and controls reflow in narrow sidebars

#### Scenario: Transfer settings and templates

- **WHEN** the analyst manages templates, group settings or sites
- **THEN** import and export controls are visually identifiable and keyboard accessible
- **AND** symbolic icons supplement actions while disabled states remain clear
