<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Toast Feedback Specification

## Purpose

Keep transient status feedback accessible without obstructing the next capture.

## Requirements

### Requirement: Notify on the initiating surface

SOCStash SHALL announce transient results without moving focus. An open sidebar SHALL NOT be
required for capture. Validation and decisions that need action SHALL stay available.

#### Scenario: Capture adjacent rows

- **WHEN** an analyst holds Ctrl and clicks two detected fields in succession
- **THEN** each save confirms on the website regardless of whether the sidebar is open
- **AND** the analyst can capture the second field without waiting for the first confirmation

#### Scenario: Set a corner

- **WHEN** the analyst selects a website corner in Appearance
- **THEN** website notifications use that viewport corner until changed, including after reload
- **AND** the four choices are top left, top right, bottom left and bottom right, defaulting to bottom right
- **AND** a full preferences transfer includes the choice

#### Scenario: Act in the sidebar

- **WHEN** a sidebar action produces feedback
- **THEN** its notification stays in the sidebar at a fixed responsive location clear of primary actions
- **AND** clearing every pair remains silent under CAP-07 §4

### Requirement: Manage a notification stack

Each surface SHALL apply CAP-07 §6–10 to transient results and preserve independent Undo actions.

#### Scenario: Review multiple results

- **WHEN** more than five results are pending
- **THEN** at most five are fully visible, newest first, with layered overflow and scrollable expansion
- **AND** hovering, focusing or expanding pauses every timer and resumption grants five seconds
- **AND** the analyst can dismiss individual results or clear all without changing stored data
