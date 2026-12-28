<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Limit case automation to the open alert

On Kibana Security Cases, STAT-05 SHALL consider only visible fields belonging to a single recognized open
alert detail table. Manual CAP-03 and CAP-04 capture and STAT-04 attribution for captured rules SHALL remain available.

#### Scenario: An analyst browses case attachments

- **WHEN** the Alerts table shows a recommended or explicitly configured field
- **THEN** the extension does not automatically capture its value
- **AND** the analyst can still deliberately capture the field

#### Scenario: An analyst opens an alert from Activity or Attachments

- **WHEN** a single recognized detail table displays eligible fields
- **THEN** only visible eligible fields in that detail may be captured automatically
- **AND** other case fields and the underlying grid remain excluded

#### Scenario: An analyst closes the alert

- **WHEN** no detail remains visible or multiple detail tables are ambiguous
- **THEN** the extension submits no automatic field values for the case
