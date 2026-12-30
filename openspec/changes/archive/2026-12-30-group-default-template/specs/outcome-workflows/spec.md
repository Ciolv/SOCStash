<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Initialize Notes from a group default

The extension SHALL apply the winning GRP-02 group's eligible default on creation and when editing a URL
moves a stash into that group. It SHALL preserve WF-02 notebook bindings and recheck eligibility
at insertion even if the stash already contains evidence.

#### Scenario: Create a stash with a matching URL

- **WHEN** a new stash matches several groups
- **THEN** it starts with the winning group's default in Notes even if the sidebar was closed
- **AND** if that group lacks a usable default the notebook stays empty

#### Scenario: Start before capture

- **WHEN** a default includes live metadata and `{{notes}}`
- **THEN** preserve live references and expand the notebook once

#### Scenario: Recheck a changed definition

- **WHEN** a saved template now requires captured evidence
- **THEN** skip automatic insertion and leave manual WF-02 insertion available

#### Scenario: Newly matching URL with empty Notes

- **WHEN** an analyst sets a stash URL that enters a group with a default and Notes are empty
- **THEN** insert the prepared template without an overwrite prompt

#### Scenario: Newly matching URL with existing findings

- **WHEN** a URL edit enters a group with a default and Notes contain findings
- **THEN** offer the same overwrite, append and cancel choices as Insert to notes before changing Notes
- **AND** overwrite replaces Notes and append keeps existing bindings and adds a blank line before the draft
- **AND** cancellation preserves the findings and keeps the new URL
- **AND** a stale decision cannot overwrite later edits or another stash

#### Scenario: Avoid repeated insertion

- **WHEN** a stash is reselected, its URL changes within one group, or the library or settings change
- **THEN** neither insert a default nor prompt to change existing Notes
