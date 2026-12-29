<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Consistent import review

All sidebar imports SHALL use one modal review with shared sections, labels and accessible errors.

#### Scenario: Review at minimum width

- **WHEN** an analyst reviews any import at 196 px
- **THEN** the actions, decisions and details wrap without horizontal scrolling and remain keyboard accessible

#### Scenario: An imported group matches a saved pattern

- **WHEN** a Groups or full Preferences import would keep a saved group with a different alias
- **THEN** the kept row identifies the saved pattern and its saved alias if present

#### Scenario: A file repeats a pool definition

- **WHEN** a Groups or full Preferences file repeats a pool ID or trimmed case-insensitive name
- **THEN** reject the file without changing settings and identify the repeated value and both entry numbers
- **AND** full Preferences identifies the affected section as `/settings/pools`

#### Scenario: Decide whether to import

- **WHEN** a preferences, statistics, managed sites, groups, query or analysis template import reaches review
- **THEN** the preview blocks background interaction until dismissed or completed
- **AND** Cancel and Escape leave saved data intact
- **AND** confirmation remains unavailable until required decisions and acknowledgements are complete
