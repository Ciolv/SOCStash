<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Stash Groups Specification

## Purpose

Organize investigations without copying captured pairs or changing activation permissions.

## Requirements

### Requirement: Explicit URL groups

The sidebar SHALL derive membership from creation URLs using activation pattern semantics and GRP-02 precedence.
Settings SHALL support explicit creation, editing and removal, optional bootstrap and aliases per GRP-03.

#### Scenario: Explicit settings

- **WHEN** an analyst previews distinct existing hosts and confirms a subset
- **THEN** only the selected patterns are added and the allowlist is unchanged

#### Scenario: Conflicts

- **WHEN** a canonical entry duplicates an existing one
- **THEN** the conflicting group is identified and no duplicate is saved

#### Scenario: Overlapping patterns

- **WHEN** a stash URL matches a domain and a specific matching tenant
- **THEN** it appears only under the most specific match
- **AND** removing that match reveals the broader one without changing the stash

#### Scenario: Ambiguous names

- **WHEN** two groups share a trimmed alias
- **THEN** both display their patterns alongside it

#### Scenario: Overlapping host suggestions

- **WHEN** an analyst checks or unchecks a suggested host under GRP-02 §15
- **THEN** selected counts SHALL match the resulting membership under GRP-02 §5 for the same data
- **AND** each unchecked count SHALL show the membership if added to the selection
- **AND** the preview SHALL leave saved groups unchanged until confirmation

### Requirement: Navigate grouped stashes

The sidebar SHALL provide all, horizontal and vertical views ordered per GRP-02 and navigable per GRP-04.
Changes to settings SHALL persist and propagate between views.

Under GRP-04 §4 and §12–13 the sidebar SHALL preserve the effective selection after following
an investigation or falling back from an empty group.

#### Scenario: First use

- **WHEN** no patterns are configured
- **THEN** horizontal tabs show one ungrouped collection without creating patterns

#### Scenario: Switch groups

- **WHEN** the analyst chooses a tab with the keyboard
- **THEN** the visible stashes change without changing the capture target

#### Scenario: Active stash changes

- **WHEN** a new stash becomes active or the selected group disappears
- **THEN** the active group is selected and empty groups are absent from navigation

#### Scenario: An activation cycle while closed

- **WHEN** an analyst browses a different group, closes the sidebar and switches away and back
- **THEN** reopening shows the active investigation's group

#### Scenario: An empty group gains members again

- **WHEN** a selected group vanishes and later returns
- **THEN** its former selection stays cleared until another selection or follow event

### Requirement: Transfer group settings

The extension SHALL export and validate versioned settings independently of managed sites.
Under GRP-03 §11, BIND-03 §8 and CAP-01 §10, validation SHALL distinguish a newer version and
identify the failing location when available.

#### Scenario: Transfer only group data

- **WHEN** an analyst exports groups
- **THEN** include group IDs, patterns, aliases, optional pool and default template references
- **AND** include only referenced pools and no analysis template bodies
- **AND** import only this data even from older settings exports, preserving unrelated preferences

#### Scenario: Invalid settings

- **WHEN** an imported file contains duplicate entries or an invalid alias
- **THEN** existing settings remain intact
- **AND** the error identifies the affected entry or field

#### Scenario: A file from a newer release

- **WHEN** the settings version exceeds the supported version
- **THEN** the sidebar explains that a newer version created the file and no settings are applied

#### Scenario: Transfer a group with a default

- **WHEN** a new group is imported with a default analysis template name
- **THEN** the saved reference is resolved against the eligible local library
- **AND** a group with no reference has no default

### Requirement: Identify each stash in the switcher

Each stash summary SHALL show its group label under GRP-02 §12 and GRP-03 §2–5,
without displaying the creation URL under STASH-10 §8.

#### Scenario: Inspect a unique alias

- **WHEN** an analyst expands an alias in a stash summary using the keyboard
- **THEN** the underlying group pattern appears without activating the stash

#### Scenario: Shared alias

- **WHEN** two groups share an alias
- **THEN** each summary includes its own pattern alongside the alias

### Requirement: Identify sites affected by settings

Settings SHALL identify groups by alias and pattern in pool usage lists, deletion confirmations,
import impact lists and group diagnostics under GRP-03 §2–5.

#### Scenario: An assigned group has a unique alias

- **WHEN** an analyst reviews or deletes its pool
- **THEN** the alias and pattern are both visible without hovering

#### Scenario: Aliases collide

- **WHEN** the affected groups share a label
- **THEN** each pattern is included once beside its alias

### Requirement: Optional default analysis template

Group settings SHALL allow zero or one default analysis template per configured URL group.
Eligible choices SHALL follow WF-02 scope for the group pattern and work without captured fields.
Unassigned SHALL have no default.

#### Scenario: Choose a template before capturing findings

- **WHEN** an analyst opens the default selector
- **THEN** allow Markdown, live metadata, dates and `{{notes}}`
- **AND** exclude templates requiring captured fields, including quoted keys and indexed occurrences

#### Scenario: Configure a group

- **WHEN** an analyst creates or edits a group
- **THEN** the form offers no default, eligible global templates and templates scoped to that pattern
- **AND** a new group starts without a default
- **AND** selecting or clearing a default takes effect only after a successful group save

#### Scenario: Unavailable default

- **WHEN** the saved name no longer identifies an eligible template
- **THEN** the group editor indicates that the reference is unavailable and allows clearing or replacing it
- **AND** the group behaves as if no default were configured

### Requirement: Open the group editor on demand

Under GRP-02 §8, Stash groups SHALL show the editor only after an analyst chooses Add group or Edit group.

#### Scenario: Browse and add

- **WHEN** an analyst opens Stash groups without a draft
- **THEN** the list offers Add group without showing a form, even when empty
- **AND** choosing Add group opens a blank draft with focus on the pattern

#### Scenario: Edit and cancel

- **WHEN** an analyst chooses Edit group
- **THEN** the editor opens with the saved settings and focus on the pattern
- **AND** cancelling either kind of draft restores the list and trigger focus without saving

#### Scenario: Save a draft

- **WHEN** an analyst submits the group editor
- **THEN** a successful save restores the list and trigger focus
- **AND** a failed save keeps the draft open for correction

### Requirement: Suggest groups when adding a group

Under GRP-02 §15, the sidebar SHALL offer saved URL suggestions only while adding a new group.

#### Scenario: Choose how to create groups

- **WHEN** an analyst chooses Add group
- **THEN** the analyst can request host suggestions without filling in a manual pattern
- **AND** confirming selected hosts returns to the list with focus on Add group

#### Scenario: Cancel a preview

- **WHEN** an analyst cancels after selecting hosts
- **THEN** no groups are created and the preview and choices are cleared
- **AND** the list and Edit group view omit the suggestion controls
