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

Each name SHALL have at least one source and at most one per registered language. The editor SHALL
retain drafts across language switches, highlight KQL, Lucene and ES|QL and check all sources
locally on save, treating placeholders as values. Syntax warnings SHALL stop the first save
and allow explicit **Save anyway** for the unchanged draft. Structural failures SHALL block saving.

#### Scenario: A syntax warning in a different language

- **WHEN** an analyst saves a valid KQL source together with an incomplete ES|QL expression
- **THEN** the editor identifies the affected language and location without updating the library
- **AND** editing the draft requires checking again before any override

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

A name SHALL appear once if any body is eligible. Copy SHALL select the eligible body for the
effective stash language or the sole eligible body when no language is set. Otherwise the analyst
SHALL choose an eligible language before substitution.

#### Scenario: A different language becomes active

- **WHEN** the effective stash language changes while choosing duplicate values
- **THEN** the request is cancelled and the next copy uses the new context

#### Scenario: Ambiguity is per occurrence

- **WHEN** a template contains two occurrences of a key with two matching values
- **THEN** the analyst chooses each independently before a clipboard write
- **AND** changing the active pairs or losing pool eligibility cancels the request

#### Scenario: Clipboard rejects a query

- **WHEN** a write fails
- **THEN** the resolved text is selectable for manual copy and is never persisted

### Requirement: Transfer only template sources

Settings SHALL export sources and validate, review and atomically merge documents under TPL-03.

Standalone and complete preferences transfer SHALL preserve all bodies as one record. Version 1
SHALL remain readable and used for single-language libraries. Version 2 SHALL represent every
entry with a name and a nonempty bodies array when any exported template has multiple sources.

#### Scenario: Two entries have matching names

- **WHEN** a saved template and incoming template have the same bodies in a different order
- **THEN** the incoming template is a duplicate
- **AND** changing even one body requires review of the entire template

#### Scenario: External update during review

- **WHEN** another view changes a conflict target
- **THEN** the old decision cannot commit and the refreshed review requires confirmation

#### Scenario: An unavailable language has saved sources

- **WHEN** the analyst requests export before deletion and the save is cancelled
- **THEN** the sources remain in the library

#### Scenario: An unavailable language is removed

- **WHEN** the analyst confirms removal of a retired language on a template with other bodies
- **THEN** only that language is removed and the remaining sources keep the template name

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

### Requirement: Manage templates in Preferences

Preferences SHALL offer independent name filtering over all saved sources and access to the
TPL-01 and TPL-03 management operations. Workspace actions SHALL scroll with captured fields.

#### Scenario: An excluded source remains editable

- **WHEN** pool membership excludes a source from the workspace
- **THEN** the analyst can find and edit it through the Preferences library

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

### Requirement: Complete retained fields explicitly

The query editor SHALL offer active-group field names for a nonempty prefix including exact matches.

#### Scenario: Explicit choice

- **WHEN** an analyst types `sou` and chooses `source.ip`
- **THEN** KQL and Lucene insert `source.ip : {{source.ip}}` and ES|QL inserts `source.ip == {{source.ip}}`
- **AND** existing comparison operators and placeholder delimiters are respected

#### Scenario: Free editing

- **WHEN** the analyst ignores or dismisses the suggestions
- **THEN** the source remains exactly as typed
- **AND** no captured values or unrelated groups are offered

#### Scenario: Complete a field on a wrapped query line

- **WHEN** a prefix has matches at a visible caret in a wrapped or scrolled query
- **THEN** a list SHALL open next to the caret without shifting the editor or covering the typed line
- **AND** it SHALL fit the sidebar, move above the line when needed and follow scrolling and resizing
- **AND** focus SHALL stay in the editor while Up and Down highlight a choice and Enter accepts it
- **AND** clicking a choice SHALL accept it, while Escape, moving the caret or leaving the editor dismisses the list

### Requirement: Complete query placeholders from history and live metadata

The query editor SHALL include active-group STAT-01 field names in TPL-01 §11 and offer WF-02 special
placeholders after unescaped `{{`, even with no captures. Suggestions SHALL omit query IDs and captured values.

#### Scenario: Write a query after a stash expires

- **WHEN** a field survives only in the active group's counts and the analyst types its prefix
- **THEN** the editor offers its normal comparison or, inside braces, just its placeholder

#### Scenario: Copy a query containing a special and a literal key

- **WHEN** the analyst chooses both `{{date}}` and `{{"date"}}` and copies the query
- **THEN** the language formatter receives the local date and the captured field respectively
- **AND** the stored source keeps both placeholders
