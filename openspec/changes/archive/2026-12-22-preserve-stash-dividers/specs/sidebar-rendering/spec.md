<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Separate adjacent stash summaries

The expanded switcher SHALL display a horizontal divider between adjacent stash summaries within each group,
including when the active stash follows another stash.

#### Scenario: An inactive stash moves ahead of the active stash

- **WHEN** an analyst pins an inactive stash and it moves above the active stash
- **THEN** a divider separates the pinned summary from the active summary

#### Scenario: The unpinned stash remains first by recency

- **WHEN** an analyst unpins the first stash and the active stash remains second
- **THEN** the divider remains visible between the two summaries
