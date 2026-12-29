<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Sub-stashes Specification

## Purpose

Organize related alert evidence in one investigation while preserving the original sources and field references.

## Requirements

### Requirement: Organize evidence

Any parent stash SHALL support one level of ordered sections with no separate retention, switcher entries,
templates, bookmarks or Notes. Manual names follow STASH-06 length rules and may repeat with disambiguation.
There SHALL be no arbitrary section limit.

#### Scenario: Organize by hand

- **WHEN** an analyst creates a section directly or during a move
- **THEN** it starts expanded after existing sections, leaving their order and expansion unchanged
- **AND** unassigned fields appear last as Case level or Ungrouped, hidden when empty
- **AND** with no visible sections the ordinary flat list remains

#### Scenario: Return to work

- **WHEN** the user switches stash or restarts
- **THEN** manual order, custom names and expansion persist
- **AND** automatic arrivals indicate new fields without expanding collapsed sections
- **AND** individual and collective collapse or expansion leave evidence available

#### Scenario: Modify sections

- **WHEN** the analyst opens section actions
- **THEN** rename, section copy, move up or down and delete are available as applicable
- **AND** verified alerts offer name reset and navigation when an authorized reliable source exists
- **AND** empty manual sections remain while empty automatic sections hide and retain identity and custom names

### Requirement: Associate verified alerts

The system SHALL group eligible captures in supported Security alert views by Elastic source, case where
applicable, alert ID and index when needed. Existing foreground, record, access and eligibility checks remain.
Automatic and manual grouping SHALL be separately configurable, both enabled by default.

#### Scenario: Capture the first verified field

- **WHEN** a field from a verified alert row or details is first saved with grouping enabled
- **THEN** a section is created or reused even after rename, distinct from other alerts under the same rule
- **AND** its fixed heading uses available rule, host or user and localized alert time, adding dates across days
- **AND** a short ID distinguishes collisions or missing labels and later metadata enriches automatic headings only

#### Scenario: Uncertain or disabled grouping

- **WHEN** identity is ambiguous, grouping is off, or a selection spans rows or comes from an unrelated document
- **THEN** an otherwise eligible capture goes directly to parent level without a destination prompt
- **AND** the sidebar indicates destination and offers Move without requiring it to be open
- **AND** an open panel, matching host or Discover document ID alone never establishes alert identity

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

### Requirement: Reuse evidence across sections

Reports and queries SHALL retain parent scope and global field ordering regardless of collapse.
Organization and deliberate copies SHALL NOT increment capture statistics.

#### Scenario: Copy evidence

- **WHEN** copying all fields
- **THEN** each sequence appears once in original order including independent copies
- **AND** Copy grouped instead repeats shared fields under each heading in display order

#### Scenario: Choose a field

- **WHEN** choosing a value in Notes or a query
- **THEN** show all section labels for shared pairs once and independent copies separately
- **AND** query options show the global field number for grouped evidence and independent copies
- **AND** ambiguous query choices remain empty with newest first until each is resolved
- **AND** Notes and analysis templates resolve `{{substash.names}}` in section display order

### Requirement: Review field details

Field details SHALL distinguish the current numbered key and value, membership and sharing state
from the field's capture sources under SUB-01.

#### Scenario: Compare two original alerts

- **WHEN** an analyst inspects a field shared by two alerts
- **THEN** separate source records label the capture time, method, alert name and ID where available
- **AND** the analyst can reveal and select each complete URL independently without opening a website

#### Scenario: Review long evidence

- **WHEN** a long value or URL fills a narrow sidebar
- **THEN** the analyst can scroll through wrapped content while a styled Close button remains available
- **AND** keyboard users can toggle the URL and dismiss the dialog with Escape or Close

### Requirement: Name a sub-stash

Sub-stash naming forms SHALL use the sidebar's labeled input and distinct primary and secondary controls.

#### Scenario: Name or rename a section

- **WHEN** an analyst creates a section, creates one during a move or renames a section
- **THEN** the name input receives focus and the primary action and Cancel remain legible at narrow widths
- **AND** submitting a valid name and cancelling retain their existing behavior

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

### Requirement: Consistent evidence controls

Evidence actions SHALL follow shared sidebar menu, choice and destructive confirmation conventions.

#### Scenario: Confirm removal safely

- **WHEN** an analyst opens the deletion dialog for a section or parent fields
- **THEN** Cancel receives focus and the destructive action has the sidebar danger treatment
- **AND** moving fields to the parent, when available, is a distinct non-destructive button

#### Scenario: Choose evidence destinations

- **WHEN** an analyst moves, links or relinks a field or restores a section
- **THEN** each available choice is a keyboard-accessible button with an icon and label
- **AND** field actions identify the field using the same summary as field details

#### Scenario: Open field actions

- **WHEN** an analyst opens the captured field action menu
- **THEN** it uses the shared menu layout, icons and destructive action styling
