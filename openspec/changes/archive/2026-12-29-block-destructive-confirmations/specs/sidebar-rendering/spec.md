<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Block destructive confirmations

The sidebar SHALL use a labelled modal for destructive confirmations. While open, other sidebar controls
SHALL be inert. Initial focus SHALL avoid committing a change. Cancel or Escape SHALL dismiss an idle
decision without changing saved data. Busy actions SHALL prevent repeat confirmation.

#### Scenario: Decide whether to remove saved data

- **WHEN** an analyst requests stash or bookmark deletion, stash URL removal, template or language removal,
  managed site, group or pool removal, history deletion or reset, or deletion to resolve a duplicate edit
- **THEN** the dialog identifies the affected data and keeps the safe option and destructive action accessible
- **AND** cancellation returns focus to the originating control or a logical replacement

#### Scenario: Protect references and existing Notes

- **WHEN** removal requires a warning about referenced fields or an analysis could overwrite existing Notes
- **THEN** present the warning or choice in a modal and preserve the available alternatives
- **AND** ordinary unreferenced pair removal retains immediate Undo without prompting

#### Scenario: Shorten retention

- **WHEN** an analyst requests a shorter retention period under STASH-07
- **THEN** require modal confirmation of possible permanent expiry before saving
- **AND** leave unchanged or longer durations and automatic expiry free of this prompt
