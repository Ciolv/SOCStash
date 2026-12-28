<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Select the template export scope

Template settings SHALL offer one **Export templates** action. It SHALL be disabled for an empty selection
and export only the checked records. A **Select all templates** checkbox SHALL reflect empty, partial
or full selection with a count across the whole library.

#### Scenario: Export a subset

- **WHEN** an analyst checks one of several templates and exports
- **THEN** the downloaded file contains only that template

#### Scenario: Select and clear all templates

- **WHEN** the analyst checks the master checkbox with other records hidden by search or pagination
- **THEN** every template is selected
- **AND** unchecking it clears the selection and disables export
