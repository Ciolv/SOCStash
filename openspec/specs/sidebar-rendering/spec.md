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
