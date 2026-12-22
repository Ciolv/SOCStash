<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Transfer group settings

The extension SHALL export and validate versioned settings independently of managed sites.
Under GRP-03 §11, BIND-03 §8 and CAP-01 §10, validation SHALL distinguish a newer version and
identify the failing location when available.

#### Scenario: Invalid settings

- **WHEN** an imported file contains duplicate entries or an invalid alias
- **THEN** existing settings remain intact
- **AND** the error identifies the affected entry or field

#### Scenario: A file from a newer release

- **WHEN** the settings version exceeds the supported version
- **THEN** the sidebar explains that a newer version created the file and no settings are applied
