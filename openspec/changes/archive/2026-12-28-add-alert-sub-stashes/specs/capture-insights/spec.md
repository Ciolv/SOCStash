<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Record-aware assistance

The application SHALL implement STAT-04 and STAT-05.

#### Scenario: Matching foreground document

- **WHEN** an authorized visible document matches the active stash and a configured URL group
- **THEN** only verified captured rules feed alert names in first-seen order without a separate editor
- **AND** automatic capture defaults on and appends only eligible visible pairs once per stash
- **AND** subsequent deletion or editing does not enable recapture of that pair

#### Scenario: Lost authorization or different record

- **WHEN** the current document loses authorization or no longer matches the active investigation
- **THEN** no automatic observations are saved

### Requirement: Manage capture assistance separately

The sidebar SHALL give Capture assistance its own preference page, separate from URL group management.

#### Scenario: Add and remove names

- **WHEN** an analyst configures any field override
- **THEN** each name has an accessible remove control and the analyst can add names by button or keyboard
- **AND** duplicates or blank additions do not change the list
- **AND** local history and statistics controls remain available on the Capture assistance page
