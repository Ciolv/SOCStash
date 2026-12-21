<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Export configured sites

The sidebar SHALL export all saved site patterns locally under `CAP-01 §8–12`. The shipped version 1 JSON schema
SHALL require exactly two root properties, integer `schemaVersion` equal to 1 and `entries`, an array of strings.

#### Scenario: Move a configuration to a clean profile

- **WHEN** an analyst exports active, denied and unsupported entries and imports the file into an empty profile
- **THEN** the destination has the same patterns including path and query case
- **AND** the file contains no grant state, pending requests, stashes or unrelated settings

#### Scenario: Export an empty list

- **WHEN** no sites are configured and the analyst exports
- **THEN** the file validates with an empty entries array

### Requirement: Validate the entire file before merging

The extension SHALL validate the file against the matching packaged schema before changing any site.
It SHALL distinguish a newer version from an invalid document under `CAP-01 §9–10`.

#### Scenario: A structural error follows a valid pattern

- **WHEN** a version 1 file has a valid first string and a non-string second entry
- **THEN** the sidebar reports the second entry's location and no settings, grants or registrations change

#### Scenario: Unsupported or unreadable input

- **WHEN** the file is unreadable, malformed, missing a version or otherwise structurally invalid
- **THEN** the sidebar reports the error with a location when available and applies nothing

#### Scenario: Newer format

- **WHEN** a JSON object declares an integer version greater than 1
- **THEN** the sidebar reports that a newer version created the file and applies nothing

### Requirement: Merge patterns without transferring access

The extension SHALL merge into the latest saved list under `CAP-01 §3–5, §11–14` without requesting permissions.
It SHALL preserve existing entries and report imported, skipped and duplicate counts per expanded pattern.
Each invalid string SHALL count as one skip.

#### Scenario: Import a mixed file twice

- **GIVEN** the list already contains `https://a.example/*`
- **WHEN** the file contains `HTTPS://A.EXAMPLE/*`, `file:///x` and two copies of `https://b.example/*`
- **THEN** the first import reports one imported, one skipped and two duplicates
- **AND** repeating it reports zero imported, one skipped and three duplicates without altering existing states

#### Scenario: Expand shorthand and keep distinct constraints

- **WHEN** an empty list receives `example.org`, `https://*.example.org/*` and two patterns differing only in query case
- **THEN** both shorthand schemes and both distinct constrained patterns are saved, with one duplicate reported

#### Scenario: Assess access locally

- **WHEN** imported patterns include a supported granted site, a supported site without access and a constrained site
- **THEN** the first follows normal activation, the second offers access recovery and the third remains unsupported
- **AND** the same authorization checks apply after restart

#### Scenario: A write fails

- **WHEN** the merged settings cannot be saved
- **THEN** the previously saved list remains intact and the sidebar reports failure without claiming any imports

### Requirement: Accessible file actions

Managed sites SHALL offer localized keyboard-operated import and export with accessible feedback under `CAP-01 §8`.

#### Scenario: Use a narrow sidebar

- **WHEN** an analyst uses either action at 196 px width
- **THEN** controls and messages reflow without horizontal scrolling and results are announced without relying on color
- **AND** cancelling file selection leaves the list unchanged
