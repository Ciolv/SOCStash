<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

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

### Requirement: Report the clipboard result in place

The sidebar SHALL use the clipboard binding in `BIND-02 §7–8` and report the result under `USE-02 §9–10`.

#### Scenario: The write resolves successfully

- **WHEN** the initiating sidebar's clipboard write succeeds
- **THEN** a brief localized and accessible status identifies the copied field or pair with long values abbreviated
- **AND** the status does not move focus or open another surface

#### Scenario: The write is rejected

- **WHEN** the clipboard write fails
- **THEN** the sidebar shows a localized error instead of success and does not retry automatically
- **AND** the pair text remains selectable for manual copy
