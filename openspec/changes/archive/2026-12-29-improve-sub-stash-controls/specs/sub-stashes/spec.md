<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Share and correct evidence

One key and trimmed value SHALL normally have one sequence and number per stash. A new verified origin
can link to an existing pair without counting a new capture. Only deliberate unlinking permits independent copies.

#### Scenario: Move a shared field

- **WHEN** a field in A and B moves from A to C
- **THEN** B and C show the same number, sources and reference with shared edits and an Undo option
- **AND** later automatic scans cannot reclaim A, while deliberate capture in A or a new alert D can link
- **AND** field details show sources, time, method, alert identity, memberships and sharing without old edited values

#### Scenario: Correct one alert

- **WHEN** Unlink is used on one occurrence
- **THEN** a new independent sequence and number preserve origin and timestamp and open for editing
- **AND** cancelling the edit preserves the split and future scans respect it
- **AND** existing references stay on the original pair and identical copies can be explicitly relinked

#### Scenario: Accessible organization

- **WHEN** an analyst uses field actions
- **THEN** Move, Link, Unlink, remove association and delete everywhere appear where applicable
- **AND** dropping a field anywhere in an expanded section or on a collapsed heading moves it and expands the target
- **AND** a drop on another field uses its containing section and never reorders fields or links by modifier
- **AND** section reordering and moves support keyboard alternatives, edge scrolling and Escape or outside cancellation
- **AND** collapsed headings and a temporary parent target accept drops without interfering with text selection

#### Scenario: Delete a section

- **WHEN** a nonempty section is deleted
- **THEN** offer move to parent, delete fields or cancel and identify exclusive and shared counts
- **AND** preserve other associations, warn about affected references and offer Undo through CAP-07 feedback
- **AND** deleting an empty section needs no confirmation unless referenced
- **AND** deleted automatic sections stay suppressed until deliberately restored
- **AND** removing the final association alone returns evidence to parent while global deletion suppresses recapture
