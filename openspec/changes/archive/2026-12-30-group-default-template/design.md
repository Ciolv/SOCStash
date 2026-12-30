<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0002 and 0003 place durable commands in the background. Firefox already matches URLs against expanded
patterns and Core ranks them. WF-02 templates have unique names and optional pattern restrictions.
The existing insertion workflow prepares a notebook with stable references, then checks the target before saving.

## Goals / Non-Goals

Initialize a draft once per qualifying transition across creation paths, including shortcuts and URL edits.
Preserve existing notes unless the analyst chooses to change them. Exclude live synchronization of drafts,
changes to query templates and any new site access.

## Decisions

- Store the optional `defaultTemplate` name with the group and validate it in group and preference transfers.
  This reuses current template identity and avoids duplicating sensitive Markdown or adding a second registry.
  Compare using `TemplateName.Same` and check `OutcomeTemplate.Eligible` against the winning pattern.
- Match the persisted URL using the existing Firefox matcher and GRP-02 precedence. Apply the Core rule in
  the command path so rendering, selecting a stash and restarting cannot trigger it.
- Check WF-02 preparation against a stash without evidence for both selection and use. This excludes captured
  keys and indexed references and allows metadata, dates and `{{notes}}` without a second parser. Prepare
  the chosen template against the actual stash for insertion, expanding existing Notes once.
- Save the URL independently of a decision about existing Notes. Reuse the insertion flow for choices,
  checking the target stash and its notebook before saving. Keep CAP-07 feedback and existing error handling.

### UI inventory

Extract the existing OutcomePanel insertion dialog into Common for reuse by URL edits targeting inactive
rows. Keep the DeleteConfirmation control and action ordering so both callers share presentation and focus.

| Surface and states             | Reference and reuse                | Firefox comparison                |
| ------------------------------ | ---------------------------------- | --------------------------------- |
| Create or edit group           | GroupSettings pool select          | Label, keyboard and wrapping      |
| Saved, unavailable or cleared  | GroupSettings group draft          | Save, cancel, busy and error      |
| Group and preference import    | GroupImportReview and ImportReview | Review, reject invalid, cancel    |
| Creation and active URL edits  | StashPanel and NotebookPanel       | Initial draft and persistence     |
| Inactive URL edits             | StashPanel switcher menu           | Target, focus and active stash    |
| Empty or scoped library        | GroupSettings pool select          | Exclude capture requirements      |
| Existing Notes                 | OutcomePanel and NoteInsertion     | Escape, append, overwrite, cancel |
| Failure or stale decision      | InvestigationPanel and CAP-07      | No lost edits, visible feedback   |

Use synthetic fixtures, light and dark themes, keyboard and pointer, and narrow, medium and wide widths.
Compare the existing manual flow with automatic insertion and record gaps for independent review.

## Risks / Trade-offs

- Renaming or deleting a template leaves a reference. Show unavailable names and ignore them until an eligible
  template with that name exists again or the analyst changes the setting.
- A stale dialog can overwrite newer notes. Retain the normal notebook version check and discard obsolete choices.
- Broader groups may also match. Resolve the owner before consulting its default so preferences cannot change
  group precedence.

## Verification

- Firefox fixture workflows exercised the saved group selection, creation with the sidebar closed, current-tab
  URL changes, inactive stash URL typing, cancellation, append, overwrite and reentry into the same group.
- Checked the group form, created notebook, insertion dialogs, import review, validation error and unavailable
  selection at 196, 610 and 990 CSS pixels in light and dark themes. A long translated label exposed the need
  to repeat unavailable names below the native select. The hint now wraps and describes the control.
- The fixture uses simulated storage, current-tab observations and port transport. These checks do not establish
  native Firefox grants or lifecycle behavior. Busy and stale transitions were not individually captured
  at every theme and width. Core tests cover stale decisions.
