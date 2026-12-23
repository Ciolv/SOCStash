<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# sidebar-rendering Specification

## Purpose

Keep navigation and interaction practical as the active stash grows to thousands of entries.

## Requirements

### Requirement: Limit rendering of distant pair content

The sidebar SHALL defer painting offscreen pair content beyond one screen in a 1,000-pair stash
while keeping pairs in position order for selection, search and keyboard access.

#### Scenario: Jump to a distant pair

- **WHEN** keyboard focus moves to the last of 1,000 pairs
- **THEN** the row and its controls become visible without paging or losing its display position
- **AND** previously visible distant content can skip rendering

#### Scenario: A narrow panel

- **WHEN** a long stash contains four-digit positions at the minimum sidebar width
- **THEN** the display numbers and controls fit without horizontal scrolling

### Requirement: Fit vertical group navigation beside stashes

For GRP-04 §6 and BIND-03 §7, Firefox SHALL show bottom-to-top group labels in columns beside
the stash list. The group region SHALL grow up to half the available width before scrolling
vertically as a single region.

#### Scenario: Another column fits

- **WHEN** the current column is full and another fits within the budget
- **THEN** the next group starts another column without scrolling

#### Scenario: A narrow sidebar with many groups

- **WHEN** the columns needed exceed half the available width
- **THEN** all groups remain keyboard accessible through one vertical scroll area
- **AND** the stash list stays beside the groups without horizontal scrolling

### Requirement: Separate adjacent stash summaries

The expanded switcher SHALL display a horizontal divider between adjacent stash summaries within each group,
including when the active stash follows another stash.

#### Scenario: An inactive stash moves ahead of the active stash

- **WHEN** an analyst pins an inactive stash and it moves above the active stash
- **THEN** a divider separates the pinned summary from the active summary

#### Scenario: The unpinned stash remains first by recency

- **WHEN** an analyst unpins the first stash and the active stash remains second
- **THEN** the divider remains visible between the two summaries
