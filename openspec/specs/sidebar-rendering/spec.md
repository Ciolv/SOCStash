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

### Requirement: Consistent extension controls and feedback

SOCStash SHALL present recognizable actions, contextual outcomes and visible keyboard focus across
the workspace, Preferences, query templates, popup and capture controls under USE-01 and PREF-01.

#### Scenario: An analyst changes the available space

- **WHEN** a menu or query chooser is visible and the available width changes
- **THEN** the actions remain reachable within the viewport and long labels wrap or have an accessible alternative

#### Scenario: An action succeeds or fails

- **WHEN** the extension reports a result
- **THEN** the message identifies its context and differentiates failure without relying on color alone
- **AND** a long captured value does not obscure the destination or change the saved value

#### Scenario: Contrast and keyboard navigation

- **WHEN** the analyst uses light, dark or forced colors
- **THEN** interactive controls remain distinguishable from ordinary text and keyboard focus remains visible

#### Scenario: Consistent evidence menus

- **WHEN** an analyst opens the stash, Captured fields or individual sub-stash actions
- **THEN** each action has a leading symbolic icon and uses the stash menu typography and spacing
- **AND** dividers separate command groups and destructive commands use the same danger style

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

### Requirement: Block destructive confirmations

The sidebar SHALL use a labelled modal for destructive confirmations. While open, other sidebar controls
SHALL be inert. Initial focus SHALL avoid committing a change. Cancel or Escape SHALL dismiss an idle
decision without changing saved data. Busy actions SHALL prevent repeat confirmation.

#### Scenario: Decide whether to remove saved data

- **WHEN** an analyst requests stash or bookmark deletion, stash URL removal, template or language removal,
  managed site, group or pool removal, history deletion or reset, or deletion to resolve a duplicate edit
- **THEN** the dialog identifies the affected data and keeps the safe option and destructive action accessible
- **AND** cancellation returns focus to the originating control or a logical replacement

#### Scenario: Protect references and existing Notes

- **WHEN** removal requires a warning about referenced fields or an analysis could overwrite existing Notes
- **THEN** present the warning or choice in a modal and preserve the available alternatives
- **AND** ordinary unreferenced pair removal retains immediate Undo without prompting

#### Scenario: Shorten retention

- **WHEN** an analyst requests a shorter retention period under STASH-07
- **THEN** require modal confirmation of possible permanent expiry before saving
- **AND** leave unchanged or longer durations and automatic expiry free of this prompt
