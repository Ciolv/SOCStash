<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Control unassigned evidence

The sidebar SHALL give the visible Case level or Ungrouped section consistent disclosure and actions
under SUB-01 while keeping it fixed last.

#### Scenario: Scan and toggle sections

- **WHEN** a stash has visible sub-stashes and unassigned fields
- **THEN** each section label starts at the same horizontal position and uses the compact Case level type size
- **AND** disclosure controls sit close to drag handles and support keyboard use
- **AND** parent expansion persists, participates in collective disclosure and opens on a drop
- **AND** the parent heading hides when empty and the flat list remains available without visible sub-stashes

#### Scenario: Copy or delete parent fields

- **WHEN** an analyst opens the parent action menu, including while collapsed
- **THEN** copy includes only unassigned fields in capture order
- **AND** deletion requires confirmation with a count and a warning for affected Notes references
- **AND** cancellation or stale confirmation leaves evidence intact
- **AND** confirmed deletion removes only unassigned fields, preserves linked sequences and offers Undo
