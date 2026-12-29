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
