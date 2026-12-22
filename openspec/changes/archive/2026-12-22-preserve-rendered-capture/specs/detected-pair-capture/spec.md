<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Respect clipping during detection and capture

Under CAP-03 §7 and CAP-04 §1 the extension SHALL reject a pair if an ancestor fully clips either end.

#### Scenario: Hidden label or field

- **WHEN** the label or value lies entirely outside the visible area of an overflow container
- **THEN** the pair has no highlight and cannot be captured through the pointer or keyboard

#### Scenario: Partly visible pair

- **WHEN** scrolling exposes part of both elements of an otherwise eligible pair
- **THEN** the pair becomes eligible for detection and capture
