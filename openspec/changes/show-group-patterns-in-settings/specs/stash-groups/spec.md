<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Identify sites affected by settings

Settings SHALL identify groups by alias and pattern in pool usage lists, deletion confirmations,
import impact lists and group diagnostics under GRP-03 §2–5.

#### Scenario: An assigned group has a unique alias

- **WHEN** an analyst reviews or deletes its pool
- **THEN** the alias and pattern are both visible without hovering

#### Scenario: Aliases collide

- **WHEN** the affected groups share a label
- **THEN** each pattern is included once beside its alias
