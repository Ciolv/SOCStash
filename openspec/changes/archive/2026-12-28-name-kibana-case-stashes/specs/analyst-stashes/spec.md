<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst stashes

## MODIFIED Requirements

### Requirement: First use and creation establish one active stash

The application SHALL provide one profile-wide active stash. It SHALL initialize an empty stash on first use
and make each stash created from the sidebar active, subject to URL reuse (`STASH-01 §1–4`,
`STASH-03 §1–2`, `STASH-04 §1–4, §6–7`, `STASH-10 §7`).

#### Scenario: First capture without opening the sidebar

- **WHEN** an analyst uses capture on an enabled site in a profile with no stashes
- **THEN** the application provides an initial active stash without requiring sidebar interaction
- **AND** feedback identifies the created stash as active and a valid capture can be saved to it

#### Scenario: Create while a stash already exists

- **WHEN** an analyst chooses New stash and no retained stash owns the observed creation URL
- **THEN** a distinct, empty, unpinned stash with a zero capture counter becomes active without a dialog
- **AND** a brief confirmation identifies it by its displayed label
- **AND** an unexpired prior stash remains reachable and its contents are unchanged

#### Scenario: An expired stash was active

- **GIVEN** the persisted active stash has expired, even if another retained stash exists
- **WHEN** the extension next evaluates stash state without an explicit request that reuses a URL owner
- **THEN** it commits the removal and a fresh empty active stash together
- **AND** the replacement has a new identity and number rather than selecting another existing stash
- **AND** the next valid manual or detected capture can save into the replacement without sidebar interaction
- **AND** normal active-stash creation feedback identifies the replacement without announcing expiry

#### Scenario: A detected field initializes the stash

- **WHEN** a pointer or keyboard capture of a detected field creates the destination stash and saves the pair
- **THEN** one non-modal notice names the newly created active stash and identifies the saved key and value
- **AND** later captures into that same stash do not announce creation again

#### Scenario: Name a new stash from a Kibana Security case

- **WHEN** an analyst creates a new stash from a verified case tab with the sidebar or shortcut
- **THEN** the application SHALL use the case title without the application breadcrumb as its initial name
- **AND** it SHALL trim the title and retain up to 64 Unicode scalars under STASH-06
- **AND** the analyst can rename or clear it as usual

#### Scenario: Preserve the fallback or the existing name

- **WHEN** the case title is unavailable or unrecognized, or creation is automatic
- **THEN** a new stash SHALL keep its numbered label
- **AND** selecting an existing URL owner or changing a creation URL SHALL never overwrite a name
