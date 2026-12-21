<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Finish a draft when the sidebar closes

The extension SHALL resolve a changed field on sidebar teardown using the same validation as foreground edits.

#### Scenario: Close while typing

- **WHEN** the panel closes with an unsaved valid field
- **THEN** the background saves the field against the original pair before reopening shows the stash

#### Scenario: Rejected draft

- **WHEN** the field is invalid or conflicts with another edit during closure
- **THEN** the stored pair remains unchanged and reopening that window shows a notice

#### Scenario: Explicit resolution

- **WHEN** a draft is canceled or handed to a save command
- **THEN** disconnecting the editor does not submit that draft again
