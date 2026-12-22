<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Complete preferences transfer

General Preferences SHALL provide accessible bottom actions implementing PREF-01 with a versioned local file.

#### Scenario: Portable configuration

- **WHEN** an analyst exports after seeing the privacy warning
- **THEN** include effective appearance and complete standalone settings, sites and templates documents
- **AND** exclude investigations, temporary state and permissions even on a fresh profile

#### Scenario: Reviewed merge

- **WHEN** all four sections validate
- **THEN** preview changes, duplicates, skips, conflicts, override losses, site access and immediate expiry
- **AND** require conflict resolution and acknowledgement of destructive retention reductions
- **AND** preserve unrelated entries and request no permissions

#### Scenario: Safe publication

- **WHEN** the analyst confirms a current review
- **THEN** publish all sections together before effects and refresh open views with section outcomes
- **AND** require fresh review if inputs change

#### Scenario: Aborted transfer

- **WHEN** validation or saving fails or the analyst cancels
- **THEN** leave the configuration intact and announce any errors with section details where known
