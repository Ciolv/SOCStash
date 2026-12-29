<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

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
