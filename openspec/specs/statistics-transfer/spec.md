<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Statistics Transfer Specification

## Purpose

Let analysts transfer local usage counts without exposing captured values or changing collection settings.

## Requirements

### Requirement: Portable local history

The extension SHALL implement STAT-06 and PREF-01 for locally enabled group collection and reviewed replacement.

#### Scenario: Dedicated transfer

- **WHEN** an analyst exports statistics
- **THEN** the document contains only retained counts with UUID group references and no captured values or URLs
- **AND** confirming a valid import replaces all counts and preserves collection and automation controls

#### Scenario: Complete transfer

- **WHEN** a complete preference file includes statistics
- **THEN** the same validated replacement is applied with reviewed template and group destinations
- **AND** an empty history clears counts while omission preserves them

#### Scenario: Unsafe replacement

- **WHEN** the document is invalid, the review is cancelled or the write fails
- **THEN** no partial replacement occurs
