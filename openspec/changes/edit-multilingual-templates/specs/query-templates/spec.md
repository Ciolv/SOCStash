<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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
