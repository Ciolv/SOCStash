<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Identify each stash in the switcher

Each stash summary SHALL show its group label under GRP-02 §12 and GRP-03 §2–5,
without displaying the creation URL under STASH-10 §8.

#### Scenario: Inspect a unique alias

- **WHEN** an analyst expands an alias in a stash summary using the keyboard
- **THEN** the underlying group pattern appears without activating the stash

#### Scenario: Shared alias

- **WHEN** two groups share an alias
- **THEN** each summary includes its own pattern alongside the alias
