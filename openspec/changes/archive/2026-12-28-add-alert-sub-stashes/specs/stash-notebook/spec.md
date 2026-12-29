<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Complete special placeholders in Notes

Notes SHALL offer the live placeholders defined in WF-01 alongside captured fields at the caret.
The explicit capture picker SHALL continue to list only captures.

#### Scenario: Write notes before capturing evidence

- **WHEN** an analyst types `{{` in Notes with an empty stash
- **THEN** the list offers `stash.name`, `stash.url`, `alert.name`, `bookmarks`, `date`, `datetime` and `substash.names`
- **AND** the recursive placeholder `{{notes}}` is absent
- **AND** choosing a placeholder inserts the token without a position, preserving it for preview and copy
- **AND** missing optional metadata contributes an empty string

#### Scenario: Distinguish a live placeholder from a captured value

- **WHEN** an analyst types `{{NAME` and the second captured field has the key `stash.name`
- **THEN** matching captures appear in displayed order, followed by matching special placeholders
- **AND** filtering ignores case and matches any part of the name or key, never the captured value
- **AND** `{{stash.name}}` resolves the current display name while `{{stash.name#2}}` tracks the original capture

#### Scenario: Complete a token with closing braces

- **WHEN** an analyst chooses a capture or special placeholder with the caret immediately before `}}`
- **THEN** the insertion reuses those braces and preserves the following text and reference bindings

#### Scenario: Insert a section name

- **WHEN** an analyst chooses a section for `{{substash.name}}` in Notes
- **THEN** the reference tracks its identity through rename, reordering and expansion in analysis templates
- **AND** deletion warns and leaves a missing binding until repaired or restored, even if a name is reused
