<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Copy Specification

## Purpose

Let analysts reuse one captured pair outside the stash without retyping the key or value.

## Requirements

### Requirement: Copy the committed pair verbatim

The sidebar SHALL copy one field or pair using `USE-02 §1–5, §12` and the stored strings from
`CAP-05 §3–5`, without modifying the stash or the host page (`USE-02 §13–14`).

#### Scenario: Key and value target the same pair

- **WHEN** an analyst clicks a key or value once and the delay in `USE-02 §6` expires without cancellation
- **THEN** only the clicked component is copied verbatim, even when the displayed text is truncated
- **AND** embedded tabs, newlines, and leading zeros in the stored value are preserved
- **AND** the clipboard receives no metadata, template substitutions, or other pairs
- **AND** the stash activity time and host page selection remain unchanged

#### Scenario: Explicit pair action

- **WHEN** an analyst invokes the row's dedicated copy button or selects Copy pair from its menu
- **THEN** the complete committed pair is copied immediately in USE-02 §2 format
- **AND** choosing Copy name or Copy value instead copies only that stored component immediately

### Requirement: Preserve editing and native text selection

The sidebar SHALL distinguish pointer copy from editing, controls, and text selection under
`USE-02 §1, §6–8`, `USE-01 §12`, and `CAP-06 §1`.

#### Scenario: A second press cancels pending copy

- **WHEN** a second primary press on the same field occurs while the copy is pending
- **THEN** the pending write is cancelled, even before the second press is released
- **AND** if Firefox reports a double-click, the field enters edit mode without scheduling a new write

#### Scenario: Native double-click outlasts the copy delay

- **WHEN** Firefox reports a double-click after the first click's copy has already been dispatched
- **THEN** the native editor still opens and the repeat click does not schedule another write

#### Scenario: Target changes before the delay expires

- **WHEN** the pair becomes hidden, removed, or edited, or the view closes while its copy is pending
- **THEN** the sidebar does not copy the old pair or retarget to another pair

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
- **THEN** the sidebar stack identifies the copied field or pair in a localized toast, abbreviating long values
- **AND** the status is announced without moving focus and expires under `CAP-07 §6–10`

#### Scenario: The write is rejected

- **WHEN** the clipboard write fails
- **THEN** the sidebar shows a localized error instead of success and does not retry automatically
- **AND** the pair text remains selectable for manual copy

### Requirement: Offer bulk copy for the active stash

The sidebar SHALL provide an active-stash bulk copy control under `USE-03 §1, §4` and
`USE-01 §3, §9, §11`, without requiring host access.

#### Scenario: Copy with a keyboard on an unconfigured site

- **WHEN** the active stash contains pairs and the analyst opens the sidebar with an empty allowlist
- **THEN** a single labeled action in the active stash's details is operable by keyboard at the minimum sidebar width
- **AND** inspecting an inactive stash does not display a bulk copy action for it

#### Scenario: The active stash becomes empty or changes

- **WHEN** all pairs are removed from the active stash or a different stash becomes active
- **THEN** the action updates with the committed sidebar state without a manual reload
- **AND** an empty stash cannot trigger a clipboard write
- **AND** a queued activation of a stale control does not copy from the old stash or retarget to the new one

### Requirement: Write a literal snapshot of all active pairs

Bulk copy SHALL follow `USE-03 §2–3, §6` and use the panel clipboard binding in `BIND-02 §7`.

#### Scenario: Copy repeated keys and multiline values

- **WHEN** the analyst activates bulk copy for a stash containing repeated keys, embedded tabs and newlines,
  leading zeros, or separator text in values
- **THEN** one plain-text clipboard write contains every committed pair in displayed position order
- **AND** pair boundaries use LF with no extra terminator, while characters inside the stored values are unchanged
- **AND** no draft text, metadata, or pairs from another stash are included
- **AND** copying leaves the active selection, stash activity, host page content, and host selection unchanged

#### Scenario: A single-pair click was waiting to copy

- **WHEN** the analyst activates bulk copy while a previous single-pair pointer copy is still pending
- **THEN** the older delayed write does not overwrite the bulk result
- **AND** subsequent single-pair pointer and keyboard copy retain their existing behavior

### Requirement: Announce the bulk clipboard outcome

The initiating sidebar SHALL report the bulk copy result under `USE-03 §5` and `BIND-02 §8`.

#### Scenario: The bulk write succeeds

- **WHEN** the clipboard write resolves successfully
- **THEN** a brief localized and accessible status identifies the count written, including the singular case
- **AND** it does not move focus or open another surface

#### Scenario: The bulk write is rejected

- **WHEN** the clipboard rejects the write
- **THEN** a localized error reports the attempted count instead of success
- **AND** the app does not retry and the pair text remains selectable for manual copy
