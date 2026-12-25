<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Investigation recommendations

## MODIFIED Requirements

### Requirement: Discover templates in the investigation

The workspace SHALL apply TPL-02 before ranking templates. With an empty search it SHALL show up to
three suggestions using STAT-03 for a URL group. Outside a URL group it SHALL rank by successful copies
during this sidebar lifetime, breaking ties alphabetically.
A trimmed nonempty search SHALL show at most ten case-insensitive name matches ordered by exact,
prefix and then substring match, with alphabetical ties. Search SHALL leave the clipboard untouched.

#### Scenario: An exact match ranks first

- **WHEN** more than ten eligible names contain a search and one equals it
- **THEN** the exact match comes first among ten results

#### Scenario: Usage changes the short list

- **WHEN** an analyst copies a result successfully and clears the search
- **THEN** that copy counts toward ranking eligible suggestions when collection is enabled
- **AND** cancelled and failed attempts do not count

#### Scenario: A query is renamed

- **WHEN** an analyst renames a template
- **THEN** the renamed query retains its local usage across investigations of the same URL group

#### Scenario: No match in a nonempty eligible library

- **WHEN** no eligible name contains the search
- **THEN** the analyst sees a distinct search message and can clear the search
