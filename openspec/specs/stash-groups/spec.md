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

### Requirement: Navigate grouped stashes

The sidebar SHALL provide all, horizontal and vertical views ordered per GRP-02 and navigable per GRP-04.
Changes to settings SHALL persist and propagate between views.

#### Scenario: First use

- **WHEN** no patterns are configured
- **THEN** horizontal tabs show one ungrouped collection without creating patterns

#### Scenario: Switch groups

- **WHEN** the analyst chooses a tab with the keyboard
- **THEN** the visible stashes change without changing the capture target

#### Scenario: Active stash changes

- **WHEN** a new stash becomes active or the selected group disappears
- **THEN** the active group is selected and empty groups are absent from navigation

### Requirement: Transfer group settings

The extension SHALL export and validate versioned settings independently of managed sites.

#### Scenario: Invalid settings

- **WHEN** an imported file contains duplicate entries or an invalid alias
- **THEN** existing settings remain intact
