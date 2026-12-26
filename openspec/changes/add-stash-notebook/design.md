<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The sidebar can close or switch stashes during a write. Pair positions change after removal
but capture sequence numbers survive edits, renumbering and restoration.

## Goals / Non-Goals

Keep one local Markdown source per stash. Preserve exact identity across pair operations,
without storing document history or rendering arbitrary HTML.

## Decisions

- Store source and reference spans with their bound sequence numbers. Carry existing spans
  through unchanged regions of edits. Refresh labels from current pairs in Core transactions.
- Require explicit confirmation for a broken reference. Reject stale confirmations and writes
  with the notebook version, retaining the draft when the analyst can still correct it.
- Support automatic conversion on complete tokens. Never replace part of an unfinished value.
  Editor undo and redo are transient snapshots with their own bindings.
- Render Markdown through escaped Razor content. Resolve captured text only as data.
  Confine selection and browser keyboard handling to a small browser adapter.

- Use the query editor's Firefox listbox and caret measurement for typed suggestions. Keep capture matching and
  sequence binding in C#. Discard stale choices and release the popup when the editor closes.
- Share the six nonrecursive placeholders and their descriptions with analysis templates. Offer matches after
  numbered captures, filtering on names only. Keep the token in the source so preview and copy use current values.
  Only analysis templates can include the notebook itself through `{{notes}}`.
- Separate the disclosure button from preview and copy so keyboard users can reach each
  action independently. Reuse the sidebar icons, labels and focus treatment. Keep editing
  controls and save feedback together below the source.

## Risks / Trade-offs

Automatic matching can surprise analysts. A separate undo step recovers literal input.
Missing references keep their source and block copying instead of guessing at replacements.
