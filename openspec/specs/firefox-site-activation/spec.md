<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox Site Activation Specification

## Purpose

Define the Firefox activation boundary so permission to access a host does not authorize execution
in documents outside an enabled entry.

## Requirements

### Requirement: Verified activation scope

The Firefox binding SHALL activate an entry only through a mechanism that preserves `CAP-01 §1, §5–6`
for both already-open and newly loaded documents. A broad host grant alone SHALL NOT authorize execution.

#### Scenario: Nonmatching document shares a granted host

- **WHEN** a new or already-open document on a granted host fails the enabled entry's path or query match
- **THEN** no extension code runs in that document and a matching control on the same host is instrumented

#### Scenario: Document changes while activation is pending

- **WHEN** a matching document is replaced by a nonmatching one before pending activation executes
- **THEN** the replacement document is not instrumented

### Requirement: Unverified entries remain inactive

The Firefox binding SHALL report a valid entry as inactive when it cannot guarantee exact activation.
It SHALL distinguish that state from missing host access under `CAP-01 §13`.

#### Scenario: Entry cannot be mapped exactly

- **WHEN** an entry is valid under `CAP-01` but no verified activation mechanism covers it
- **THEN** it remains visible and inactive with an explanation, without broad registration or attempted injection

### Requirement: Activation follows current authorization

Reconciliation SHALL enforce `CAP-01 §6, §13–14` without treating derived registrations as authorization.

#### Scenario: Startup or grant change invalidates instrumentation

- **WHEN** startup, removal, or revocation invalidates an entry's authorization
- **THEN** stale registration is removed and pending activation does not instrument the document
- **AND** already-open documents stop producing capture actions without a reload
- **AND** remaining independently authorized entries keep their coverage

### Requirement: Managed site controls are grouped by entry

The Firefox sidebar SHALL retain site management in a distinct section below Stashes. Each managed
entry SHALL group its pattern, activation state, and available actions (`CAP-01 §8, §13`).

#### Scenario: Scan multiple managed sites

- **WHEN** the sidebar shows multiple managed entries
- **THEN** the section heading is subordinate to the stash workflow and the add form belongs to the site section
- **AND** each pattern is selectable body text rather than a heading
- **AND** each entry's status, Remove action, and access recovery action when available belong to that entry

#### Scenario: Operate a narrow sidebar

- **WHEN** a managed pattern or localized label is long at Firefox's narrowest sidebar width
- **THEN** the entry reflows without horizontal scrolling and its controls remain keyboard reachable
- **AND** each activation state is identifiable without relying on color
