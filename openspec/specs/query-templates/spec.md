<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Query Templates Specification

## Purpose

Reuse analyst-authored query sources with values from the active stash while keeping resolved text local and transient.

## Requirements

### Requirement: Save local query sources

The sidebar SHALL manage an independent source library using TPL-01 §1–3, §10 and LANG-04 §6.

#### Scenario: A template is saved or removed

- **WHEN** an analyst creates, edits or deletes a template successfully
- **THEN** the library announces the result through a polite status region without focusing the message
- **AND** each confirmation clears after five seconds, even when the previous message had the same text
- **AND** validation errors stay available for correction

#### Scenario: An invalid edit stays local

- **WHEN** an analyst enters an unclosed placeholder or a colliding name
- **THEN** the draft remains visible with an error and saved data stays unchanged

### Requirement: Resolve eligible templates on explicit request

The sidebar SHALL follow TPL-01 §4–10 and TPL-02 when selecting a template, resolving active pairs
and copying formatted text.

#### Scenario: Ambiguity is per occurrence

- **WHEN** a template contains two occurrences of a key with two matching values
- **THEN** the analyst chooses each independently before a clipboard write
- **AND** changing the active pairs or losing pool eligibility cancels the request

#### Scenario: Clipboard rejects a query

- **WHEN** a write fails
- **THEN** the resolved text is selectable for manual copy and is never persisted

### Requirement: Transfer only template sources

Settings SHALL export sources and validate, review and atomically merge documents under TPL-03.

#### Scenario: External update during review

- **WHEN** another view changes a conflict target
- **THEN** the old decision cannot commit and the refreshed review requires confirmation

#### Scenario: An unavailable language has saved sources

- **WHEN** the analyst requests export before deletion and the save is cancelled
- **THEN** the sources remain in the library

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
