<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst Stashes Specification

## Purpose

Let analysts switch between independent investigations and resume the selected stash after a restart.

## Requirements

### Requirement: First use and creation establish one active stash

The application SHALL provide one profile-wide active stash. It SHALL initialize an empty stash on first use
and make each stash created from the sidebar active (`STASH-01 §1–4`, `STASH-03 §1–2`,
`STASH-04 §1–4, §6–7` within this slice).

#### Scenario: First capture without opening the sidebar

- **WHEN** an analyst uses capture on an enabled site in a profile with no stashes
- **THEN** the application provides an initial active stash without requiring sidebar interaction
- **AND** feedback identifies the created stash as active and a valid capture can be saved to it

#### Scenario: Create while a stash already exists

- **WHEN** an analyst chooses New stash
- **THEN** a distinct, empty, unnamed, unpinned stash with a zero capture counter becomes active without a dialog
- **AND** a brief confirmation identifies it by its displayed label
- **AND** the prior stash remains reachable and its contents are unchanged

### Requirement: Stash selection and captured data are durable

The application SHALL preserve stash identity, order of captured pairs, and slice metadata while switching.
It SHALL persist the stash data and active selection together without partial state
(`STASH-01 §2, §4, §6–7`, `STASH-02 §2–6`, `STASH-03 §3–5`).

#### Scenario: Resume two separate investigations after Firefox restart

- **WHEN** an analyst enables a supported synthetic site on Firefox ESR, captures a labeled value into A,
  creates and activates B, captures a different labeled value into B, and switches back to A
- **AND** Firefox restarts in the same profile
- **THEN** the sidebar shows A as active and A contains only its original pair
- **AND** selecting B shows only B's pair, with neither pair changed or renumbered
- **AND** reopening the view and restoring A do not update A's last activity

#### Scenario: Background interruption around a write

- **WHEN** the background is interrupted before or after a stash-state commit
- **THEN** an uncommitted write does not affect the recovered state
- **AND** a committed write survives even if its response was lost
- **AND** the recovered active selection resolves to an existing stash

### Requirement: Native sidebar reflects committed state

The Firefox sidebar SHALL allow inspection, creation, activation, removal, and pair copy without reading the
current page or owning stash state. It SHALL remain user-controlled and reflect the same committed stash state in every
window (`USE-01 §1–9, §11–14`, `STASH-01 §3, §5`, `STASH-03 §7`, `BIND-02 §1–6, §9–10` within this slice).

#### Scenario: Inspect and switch stashes without host access

- **WHEN** an analyst opens the sidebar on a site without access or with an empty allowlist
- **THEN** the flat stash list shows distinct labels, pair counts, last activity, and a visible and accessible
  active indicator, ordered by most recent activity
- **AND** one action, available by keyboard, selects any listed stash
- **AND** Stashes is the first sidebar section, with the creation control grouped with its heading
- **AND** each stash's label and metadata are grouped in one row
- **AND** the active stash's own row shows either a clear empty state or numbered, selectable pairs in stored order
- **AND** inactive rows allow access to their pairs and removal actions without changing the active stash
- **AND** the included controls remain operable at Firefox's narrowest sidebar width

#### Scenario: Open and reopen views reflect the same state

- **WHEN** a capture, creation, switch, deletion, clear, or undo commits while multiple sidebars are open,
  or while one is closed
- **THEN** open views update without manual reload and a reopened view rehydrates from committed state
- **AND** the extension neither opens a closed sidebar to show feedback nor writes to the host page
  in response to sidebar interaction

#### Scenario: Switch between inline stash details

- **WHEN** an analyst activates another stash from the sidebar
- **THEN** the active indicator and inline contents reflect the newly active stash
- **AND** the previous stash retains its summary but no longer shows its contents
- **AND** the keyboard focus indicator remains distinct from the active indicator

#### Scenario: Copy from visible stash details without host access

- **WHEN** an analyst copies a visible pair while inspecting an active or inactive stash with an empty allowlist
- **THEN** the sidebar supports pair copy without requesting host access or changing the active stash
