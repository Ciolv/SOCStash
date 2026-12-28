<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Case attachment alerts

## ADDED Requirements

### Requirement: Capture fields in a Kibana case attachment

On authorized Kibana Security case Attachments tabs, SOCStash SHALL offer recognized alert grid
and detail fields through the same CAP-03 and CAP-04 paths as Alerts under PLAT-02.

#### Scenario: An analyst investigates an attached alert

- **WHEN** a visible attached alert cell has a unique visible column heading
- **THEN** Ctrl+click and the keyboard chooser offer the current cell with the visible heading
- **AND** opening its alert detail allows capture of individual fields and available type declarations

#### Scenario: An analyst opens an alert from case Activity

- **WHEN** a recognized alert detail table opens on Activity, including the default case tab
- **THEN** SOCStash SHALL offer its fields without treating other case grids as attachment alerts

#### Scenario: The tab changes within the same document

- **WHEN** the current case URL leaves Attachments while a chooser is open
- **THEN** a previously offered grid cell cannot be captured through a stale profile match
- **AND** generic detection remains available on authorized pages
