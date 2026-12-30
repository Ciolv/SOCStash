<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Complete analysis placeholders at the caret

The Markdown editor SHALL offer active-group STAT-01 field names and retained fields alongside WF-02
special placeholders after unescaped `{{`. Ungrouped stashes SHALL use only their own field names.

#### Scenario: Write or edit a reusable report

- **WHEN** an analyst types `{{` or part of a placeholder
- **THEN** the list offers matching keys without values and matching specials with descriptions
- **AND** arrows and Enter or a click insert a reusable token, preserving any closing braces
- **AND** Escape dismisses the list without changing the source

#### Scenario: Complete a reserved field name

- **WHEN** a field key also names a special placeholder
- **THEN** selecting the field inserts a quoted JSON key distinct from the live placeholder
