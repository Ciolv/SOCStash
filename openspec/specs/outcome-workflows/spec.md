<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Outcome Workflows Specification

## Purpose

Assemble repeatable Markdown reports and maintain investigation links without exporting stash contents.

## Requirements

### Requirement: Reusable analysis templates

The sidebar SHALL support named global and URL-group Markdown templates under WF-02.

#### Scenario: Choose from the workspace

- **WHEN** an analyst searches above Notes
- **THEN** eligible analysis templates offer copy and insertion without management controls

#### Scenario: Manage templates

- **WHEN** an analyst chooses Manage analysis templates in the application menu or opens the preference page
- **THEN** the library immediately offers creation, search, editing, deletion, import and selection for export
- **AND** the editor distinguishes captured fields from special placeholders and supports multiple URL groups

#### Scenario: Distinguish repeated values

- **WHEN** an analyst inserts a template with an indexed key into nonempty notes
- **THEN** append, overwrite and cancel are available
- **AND** insertion binds the specified occurrence and expands notes once

#### Scenario: Copy an eligible analysis

- **WHEN** the analyst chooses direct copy
- **THEN** the selected source resolves against the current stash and local clock without editing notes

#### Scenario: Choose among captured values

- **WHEN** an analyst copies or inserts an analysis with several matches for an unindexed field
- **THEN** the sidebar SHALL offer a blank selection for each ambiguous occurrence in the template
- **AND** list captures newest first with their section context, including collapsed sections
- **AND** wait for all choices, then bind the selected sequences before any append or overwrite decision
- **AND** leave missing fields unresolved and preserve explicit indexes and live metadata

#### Scenario: Abandon a pending analysis

- **WHEN** the analyst cancels, or the evidence, notebook, active stash or selected template changes
- **THEN** discard pending choices without writing to Notes or the clipboard

### Requirement: Portable analysis templates

Transfer SHALL review conflicts and preserve URL-group restrictions under WF-03.

#### Scenario: Unknown group

- **WHEN** an imported template restricts a source to a missing pattern
- **THEN** the template remains restricted and editable

### Requirement: Local bookmarks

Stashes SHALL support named, manually ordered HTTP(S) links under WF-04 and WF-05.

#### Scenario: Save an external link

- **WHEN** an analyst bookmarks a URL outside eligible sites
- **THEN** the URL can open in a new tab without enabling capture
- **AND** exact duplicates are rejected

#### Scenario: Choose whether to name new bookmarks

- **WHEN** an analyst changes **Ask for a name when bookmarking** under Preferences, Investigations, Bookmarks
- **THEN** the choice SHALL persist across open views and apply to new bookmarks on returning to the workspace
- **AND** the workspace SHALL retain bookmark actions and omit the global preference
- **AND** turning the prompt off SHALL leave existing names and later renaming available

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
