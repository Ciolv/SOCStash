<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analysis templates and stash bookmarks

These requirements cover workflow items 31–34. They extend the notebook, TPL-03, PREF-01 and CAP-07.

## WF-02 Analysis templates

**Release:** v1.1 · **MoSCoW:** Must · **Depends on:** WF-01, GRP-01, TPL-01, CAP-07 · **Trace:** item 31

**Statement**

1. Analysts can create, edit and delete named Markdown templates. Names follow TPL-01 uniqueness and length rules.
   The source must contain non-whitespace text and fit in 64 KiB of UTF-8.
   Preferences provides a searchable library and distinguishes captured fields from special placeholders.
   After `{{`, offer the field names and special placeholders from TPL-01 §11 with the same keyboard and
   pointer controls. Insert only the reusable placeholder. Quote literal keys containing `#` or reserved names.
   The application menu provides separate **Manage query templates** and **Manage analysis templates** actions.
2. Templates apply globally or to one or more configured URL group patterns. Match the active stash's owning group
   exactly. A missing group remains in the editable definition and never silently becomes a global scope.
3. Above Notes, search eligible templates by name and select one to copy its Markdown.
   Keep creation, editing and transfer in Preferences. A resolved report copies directly.
   Keep the source unchanged. On clipboard failure provide a selectable manual copy.
4. **Insert to notes** inserts into the active notebook. When notes are nonempty, offer a modal with append,
   overwrite and cancel. Append after a blank line. A changed stash or notebook cancels the choice. Keep notebook
   references when appending or expanding notes. Expand `{{notes}}` once and never parse substituted values again.
5. The template syntax follows the query placeholder delimiters and escape convention. Resolve exact keys without
   query-language escaping. A trailing `#N` selects the one-based occurrence of this key in display order.
   Missing fields or invalid indexes block use and identify the offending placeholder. Quoted JSON keys refer
   to the literal field name, including reserved names.
   Resolve a single match directly. For multiple matches to an unindexed field, use the query template
   chooser before copy or insertion. Require an explicit selection per occurrence and show matches newest
   first with sub-stash context. Each sequence appears once, including fields in collapsed sections.
   Cancelling or changing the template, active stash, evidence or notebook discards pending selections.
6. Inserting a field converts its per-key occurrence to the notebook's global displayed position and binds its
   stable sequence. Metadata references remain dynamic. Evaluate a report with a single local clock reading.
   Unavailable optional metadata contributes an empty string. A wholly blank result cannot replace the clipboard.

7. Each configured URL group may name one optional default. Offer only templates in scope that work without
   captured fields, including templates with live metadata, dates and `{{notes}}`. Save or clear the name with
   the group. Mark missing or ineligible references unavailable and skip them until the name is eligible again.
8. On creation, initialize Notes with the winning group's eligible default under GRP-02, including when the
   sidebar is closed. When setting a URL moves a stash into a group, apply its default directly to empty Notes.
   For existing findings, follow the insertion choices in §4. Cancellation keeps the saved URL.
   Reselection, same-group URL edits and preference changes leave Notes alone.

| Placeholder          | Result                                                                         |
| -------------------- | ------------------------------------------------------------------------------ |
| `{{notes}}`          | The active notebook with its references intact                                 |
| `{{stash.name}}`     | Display name, including the fallback when unnamed                              |
| `{{stash.url}}`      | Creation URL                                                                   |
| `{{alert.name}}`     | Distinct original captured rule names in first-seen order, separated by commas |
| `{{substash.names}}` | Current visible sub-stash names in display order, separated by commas          |
| `{{bookmarks}}`      | Markdown bullet list in manual order, displaying the name when present         |
| `{{date}}`           | Local ISO calendar date                                                        |
| `{{datetime}}`       | Local ISO date and time with seconds and UTC offset                            |

**Rationale**

A report can reuse evidence without silently choosing the wrong repeated value.

## WF-03 Transfer of analysis templates

**Release:** v1.1 · **MoSCoW:** Must · **Depends on:** WF-02, PREF-01, TPL-03 · **Trace:** item 32

**Statement**

1. Analysts can export one, selected or all definitions and review an import before applying it.
   Use [the version 1 document](../../src/SOCStash.Browser.Firefox/wwwroot/outcome-templates-v1.schema.json).
   Invalid documents fail as a whole. Store only the name, source and group patterns.
2. Skip exact duplicates. Require an explicit ignore, valid rename or replace decision for each name conflict.
   Apply against the reviewed revision. Recheck a changed destination before saving.
3. Complete preferences include the library and bookmark prompt preference. Preserve destination settings
   when absent in an older file. Include both in the reviewed atomic publication.
   Exclude saved links, notes, captured values, alert names and generated reports.

**Rationale**

Review protects existing sources and keeps restricted reports scoped across profiles.

## WF-04 Per-stash bookmarks

**Release:** v1.1 · **MoSCoW:** Must · **Depends on:** STASH-03, STASH-10, CAP-01 · **Trace:** item 33

**Statement**

1. Each stash owns an ordered list of HTTP(S) URLs with optional names. Accept a URL available from the active tab
   or entered manually. Keep the entered URL after trimming outer whitespace. Reject credentials, embedded whitespace,
   control characters, unsafe schemes and exact duplicates. Match case and retain the query and fragment.
2. Display the name when present, otherwise the URL. Support rename, clearing a name, move up, move down and removal.
   Confirm removal in a modal before writing the updated list.
   Opening always creates a new tab in the current window. Saving or opening a link does not grant site permissions.
3. Save the list through the stash transaction after checking the previous list and stash identity.
   Switching stashes abandons uncommitted bookmark entries.

**Rationale**

Links stay with the investigation without changing capture access.

## WF-05 Optional name prompt

**Release:** v1.1 · **MoSCoW:** Must · **Depends on:** WF-04, PREF-01 · **Trace:** item 34

**Statement**

1. Ask for a name by default and suggest the current tab's title when Firefox makes it available.
2. Place **Ask for a name when bookmarking** in **Preferences** under **Investigations → Bookmarks**.
   Keep the setting out of the stash workspace. Persist it across restarts and update other open sidebars.
3. Disabling the prompt saves new links unnamed and leaves existing names and later renaming available.

**Rationale**

Analysts can save links quickly and decide later which ones need labels.

## Evidence

- [Analysis template rules](../../tests/SOCStash.Core.Tests/OutcomeTemplateTests.cs)
  and [bookmark edits](../../tests/SOCStash.Core.Tests/Stashes/BookmarkTests.cs)
- [Panel state](../../tests/SOCStash.Sidebar.Tests/OutcomePanelTests.cs)
- [Firefox workflows](../../tests/playwright/workflows/outcomes.spec.ts)
  and [complete transfer](../../tests/playwright/workflows/preferences-transfer.spec.ts)
