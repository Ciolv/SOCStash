<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## Purpose

Keep the language choices for settings and the output formats for query templates synchronized.

## ADDED Requirements

### Requirement: Register complete output formats

Each registered language SHALL have a unique case-sensitive ID, a label and a formatter for a whole captured value.

#### Scenario: Settings and copy agree

- **WHEN** a language appears in the registry
- **THEN** the template renderer can select its formatter by the same ID

#### Scenario: Unsupported output

- **WHEN** an ID is unknown or a value cannot be represented
- **THEN** formatting fails without returning raw data

### Requirement: Elastic reference output

The reference adapter SHALL support KQL, Lucene and ES|QL as quoted string literals.

#### Scenario: Preserve literal content

- **WHEN** the captured value contains quotation marks, backslashes or wildcard characters
- **THEN** the output represents a single quoted value with escaped delimiters and literal backslashes

#### Scenario: Control characters

- **WHEN** a value contains a tab or line break
- **THEN** KQL and ES|QL escape it and Lucene rejects it
