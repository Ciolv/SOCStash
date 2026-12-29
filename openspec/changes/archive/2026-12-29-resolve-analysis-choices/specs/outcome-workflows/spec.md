<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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
