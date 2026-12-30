<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Complete query placeholders from history and live metadata

The query editor SHALL include active-group STAT-01 field names in TPL-01 §11 and offer WF-02 special
placeholders after unescaped `{{`, even with no captures. Suggestions SHALL omit query IDs and captured values.

#### Scenario: Write a query after a stash expires

- **WHEN** a field survives only in the active group's counts and the analyst types its prefix
- **THEN** the editor offers its normal comparison or, inside braces, just its placeholder

#### Scenario: Copy a query containing a special and a literal key

- **WHEN** the analyst chooses both `{{date}}` and `{{"date"}}` and copies the query
- **THEN** the language formatter receives the local date and the captured field respectively
- **AND** the stored source keeps both placeholders
