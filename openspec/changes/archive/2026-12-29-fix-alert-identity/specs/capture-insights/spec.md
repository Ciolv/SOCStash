<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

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
