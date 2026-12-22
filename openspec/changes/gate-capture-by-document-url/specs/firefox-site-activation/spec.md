<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Verified activation scope

The Firefox binding SHALL activate an entry only through a mechanism that preserves `CAP-01 §1, §5–6`
for both already-open and newly loaded documents. On configured hosts with access, only the URL
checker MAY run outside matching routes. The checker SHALL use no page content. The binding
SHALL stop page interaction on route exit and reauthorize on entry, including same-document changes.

#### Scenario: Nonmatching document shares a granted host

- **WHEN** a new or already-open document on a granted host fails the enabled entry's path or query match
- **THEN** only the URL checker runs there and capture remains available in a matching document

#### Scenario: Document changes while activation is pending

- **WHEN** a matching document is replaced by a nonmatching one before pending activation executes
- **THEN** the replacement document is not instrumented

#### Scenario: History changes without loading a new document

- **WHEN** a matching page switches to a nonmatching path or query before Firefox reports the change
- **THEN** capture actions and deferred detection are blocked immediately and existing overlays are removed
- **AND** returning to a match requires renewed authorization

#### Scenario: Explicit port

- **WHEN** a configured entry specifies port 8443
- **THEN** the host grant permits URL checks on other ports but this entry authorizes capture only on 8443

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
- **THEN** the first follows normal activation, the second offers access recovery and the third follows its exact URL constraints
- **AND** the same authorization checks apply after restart

#### Scenario: A write fails

- **WHEN** the merged settings cannot be saved
- **THEN** the previously saved list remains intact and the sidebar reports failure without claiming any imports
