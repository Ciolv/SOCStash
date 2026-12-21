<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Discover templates in the investigation

The workspace SHALL apply TPL-02 before ranking templates. With an empty search it SHALL show up to
three templates by successful copies during this sidebar lifetime, breaking ties alphabetically.
A trimmed nonempty search SHALL show at most ten case-insensitive name matches ordered by exact,
prefix and then substring match, with alphabetical ties. Search SHALL leave the clipboard untouched.

#### Scenario: An exact match ranks first

- **WHEN** more than ten eligible names contain a search and one equals it
- **THEN** the exact match comes first among ten results

#### Scenario: Usage changes the short list

- **WHEN** an analyst copies a result successfully and clears the search
- **THEN** that copy counts toward the three most used templates
- **AND** cancelled and failed attempts do not count

#### Scenario: No match in a nonempty eligible library

- **WHEN** no eligible name contains the search
- **THEN** the analyst sees a distinct search message and can clear the search

### Requirement: Manage templates in Preferences

Preferences SHALL offer independent name filtering over all saved sources and access to the
TPL-01 and TPL-03 management operations. Workspace actions SHALL scroll with captured fields.

#### Scenario: An excluded source remains editable

- **WHEN** pool membership excludes a source from the workspace
- **THEN** the analyst can find and edit it through the Preferences library
