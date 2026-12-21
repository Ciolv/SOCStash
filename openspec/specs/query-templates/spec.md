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
