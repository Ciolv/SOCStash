<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Query adapters

## Purpose

Keep the language choices for settings and the output formats for query templates synchronized.

## Requirements

### Requirement: Register complete output formats

Each registered language SHALL have a unique case-sensitive ID, a label and a formatter for a whole captured value.
Under PLAT-01 the registry SHALL reject conflicting or incomplete registrations before exposing any choices.

#### Scenario: Settings and copy agree

- **WHEN** a language appears in the registry
- **THEN** the template renderer can select its formatter by the same ID

#### Scenario: Unsupported output

- **WHEN** an ID is unknown or a value cannot be represented
- **THEN** formatting fails without returning raw data

#### Scenario: Conflicting or incomplete registration

- **WHEN** built-in adapters supply a duplicate ID, blank ID, blank label or missing formatter
- **THEN** registration fails without overwriting an existing language or publishing a partial registry

#### Scenario: Independent output providers

- **WHEN** adapters register distinct IDs and complete formats
- **THEN** each ID selects its own label and formatter regardless of provider order

### Requirement: Elastic reference output

The reference adapter SHALL support KQL, Lucene and ES|QL using the selected pair's declared
category. Only complete supported number and Boolean tokens SHALL use typed syntax.
Other representable values SHALL use quoted string literals.

#### Scenario: Preserve literal content

- **WHEN** the captured value contains quotation marks, backslashes or wildcard characters
- **THEN** the output represents a single quoted value with escaped delimiters and literal backslashes

#### Scenario: Control characters

- **WHEN** a value contains a tab or line break
- **THEN** KQL and ES|QL escape it and Lucene rejects it

#### Scenario: Explicit numeric and Boolean declarations

- **WHEN** a selected value has a numeric declaration and a canonical decimal form or is a declared lowercase Boolean
- **THEN** the language formatter emits a numeric or Boolean literal without changing the stored text
- **AND** Lucene escapes a leading minus while KQL and ES|QL keep it unescaped

#### Scenario: Preserve uncertain or unsafe text

- **WHEN** a value has no declaration, is text, a date or an IP address, or fails the complete typed literal grammar
- **THEN** the formatter applies its existing string quoting, escaping and rejection rules
- **AND** leading zeros and localized display text are preserved

#### Scenario: Multiple values for the same key

- **WHEN** the analyst chooses different values for two occurrences of the same key
- **THEN** each occurrence uses its own selected value and declaration
