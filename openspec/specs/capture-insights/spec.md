<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Capture Insights Specification

## Purpose

Offer local, inspectable assistance for repeated capture and query work inside a URL group.

## Requirements

### Requirement: Group usage

The application SHALL implement STAT-01 through STAT-03.

#### Scenario: Successful grouped work

- **WHEN** an analyst captures fields or uses a query in a URL group
- **THEN** local three-month counts omit captured values and survive stash deletion
- **AND** the analyst can filter, remove and reset entries or disable collection
- **AND** top ten highlights respect overrides and three query suggestions use eligible templates and stable IDs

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

### Requirement: Use verified document identity independently of field counts

SOCStash SHALL retain the verified alert ID as metadata when grouping eligible evidence.
Reading this metadata SHALL NOT create a captured pair or a statistics entry.

#### Scenario: Open two alerts of the same rule

- **WHEN** one alert uses an unquoted document ID and the other uses a single-quoted ID in Kibana
- **THEN** distinct verified IDs produce distinct alert sections under the case with grouping enabled
- **AND** an identical eligible field links to both sections as one pair with one count
- **AND** quoting alone does not distinguish records for capture or resume

#### Scenario: Capture the ID as evidence

- **WHEN** an analyst captures `_id` manually or it qualifies through the normal automatic field list
- **THEN** it remains a regular field subject to normal duplicate and statistics rules

#### Scenario: Inconsistent or malformed flyout

- **WHEN** the flyout is malformed or contradicts the visible alert ID or index
- **THEN** its identity cannot assign evidence to an alert section
