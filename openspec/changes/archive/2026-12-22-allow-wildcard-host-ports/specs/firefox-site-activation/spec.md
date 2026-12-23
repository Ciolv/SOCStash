<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Allow a whole-host wildcard with an explicit port

Shared site and group patterns SHALL accept a whole-host wildcard followed by a valid decimal port.
Matches SHALL require the same effective port under CAP-01 §3–5 and GRP-02 §1.

#### Scenario: An analyst configures a service across hosts

- **WHEN** a managed site and a stash group each use `https://*:8443/*`
- **THEN** HTTPS URLs on port 8443 match on any host
- **AND** the Firefox grant for `https://*/*` alone cannot authorise capture or group membership on other ports

#### Scenario: The pattern specifies the default port

- **WHEN** the pattern is `https://*:443/*`
- **THEN** an HTTPS URL without a written port matches

#### Scenario: Invalid wildcard port

- **WHEN** the port after the wildcard and colon is missing, nonnumeric or larger than 65535
- **THEN** site and group validation reject the pattern
