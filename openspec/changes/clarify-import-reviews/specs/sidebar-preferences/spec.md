<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Consistent import review

Full preferences, Groups, Templates and Managed sites SHALL use shared review sections, labels and accessible errors.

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
