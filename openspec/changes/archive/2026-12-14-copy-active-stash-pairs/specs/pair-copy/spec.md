<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Pair Copy Delta

## ADDED Requirements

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
