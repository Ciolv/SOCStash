<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Copy Spec Delta

## Purpose

Let analysts reuse one captured pair outside the stash without retyping the key or value.

## ADDED Requirements

### Requirement: Copy the committed pair verbatim

The sidebar SHALL copy one pair using the plain-text output of `USE-02 §2–5, §12` and the stored strings from
`CAP-05 §3–5`, without modifying the stash or the host page (`USE-02 §13–14`).

#### Scenario: Key and value target the same pair

- **WHEN** an analyst clicks a key or value once and the gesture is confirmed as a single click
- **THEN** either field copies the same complete committed pair, even when the displayed text is truncated
- **AND** embedded tabs, newlines, and leading zeros in the stored value are preserved
- **AND** the clipboard receives no metadata, template substitutions, or other pairs
- **AND** the stash activity time and host page selection remain unchanged

### Requirement: Preserve editing and native text selection

The sidebar SHALL distinguish pointer copy from editing, controls, and text selection under
`USE-02 §1, §6–8`, `USE-01 §12`, and `CAP-06 §1`.

#### Scenario: Double-click edits without an app clipboard write

- **WHEN** a second click starts within the system double-click interval and completes a double-click on a field
- **THEN** that field enters edit mode
- **AND** neither click writes the pair to the clipboard

#### Scenario: Drag to select text or operate a row control

- **WHEN** the analyst drags to select text or activates another control in the row
- **THEN** the selection or control operates normally without triggering pair copy

### Requirement: Provide an immediate keyboard copy action

The sidebar SHALL support the focused-pair shortcut in `USE-02 §11` and `USE-01 §11–12`.

#### Scenario: Copy with a focused row

- **WHEN** the analyst invokes the platform copy shortcut with a pair row focused and no text selected
- **THEN** the same committed pair is copied without the pointer delay

#### Scenario: Copy a selection or text from an editor

- **WHEN** the analyst invokes the platform copy shortcut with selected text or focus in an editor
- **THEN** native copy handling takes precedence without an application pair-copy write

### Requirement: Report the clipboard result in place

The sidebar SHALL use the clipboard binding in `BIND-02 §7–8` and report the result under `USE-02 §9–10`.

#### Scenario: The write resolves successfully

- **WHEN** the initiating sidebar's clipboard write succeeds
- **THEN** a brief localized and accessible status identifies the pair using an abbreviated long value
- **AND** the status does not move focus or open another surface

#### Scenario: The write is rejected

- **WHEN** the clipboard write fails
- **THEN** the sidebar shows a localized error instead of success and does not retry automatically
- **AND** the pair text remains selectable for manual copy
