<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Managed sites

## MODIFIED Requirements

### Requirement: Managed site controls are grouped by entry

The Firefox sidebar SHALL retain site management in Preferences with a direct menu shortcut. Each managed
entry SHALL group its pattern, activation state, and available actions (`CAP-01 §8, §13`).

#### Scenario: Scan multiple managed sites

- **WHEN** the sidebar shows multiple managed entries
- **THEN** the section has a clear heading and the add form belongs to the site section
- **AND** each pattern is selectable body text rather than a heading
- **AND** each entry's status, Remove action, and access recovery action when available belong to that entry

#### Scenario: Operate a narrow sidebar

- **WHEN** a managed pattern or localized label is long at Firefox's narrowest sidebar width
- **THEN** the entry reflows without horizontal scrolling and its controls remain keyboard reachable
- **AND** each activation state is identifiable without relying on color
