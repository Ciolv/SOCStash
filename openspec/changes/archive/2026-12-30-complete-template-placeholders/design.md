<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Both editors are mounted for an active stash. GroupView already checks group membership before listing retained keys.
Only Query source calls attachChoices. Notes uses the same underlying attachCompletion list.

## Goals / Non-Goals

Keep typing local, undoable and independent of capture values. Leave Notes, collection and group eligibility unchanged.

## Decisions

Combine STAT-01 field names and retained names once per group refresh in Core. Keep active-group isolation for
both libraries, even for global templates. Use only current pairs when ungrouped. Keep comparison completion for
plain query prefixes. Inside braces use a shared Core edit range and the template help catalogue.
Resolve unquoted specials on explicit query copy with the notebook resolver and language formatter.
JSON quoting disambiguates literal keys without a new grammar.

## Firefox inventory

- OutcomePanel create and edit, empty or filtered Markdown, dismissed and accepted choices, help and save or cancel.
  Reuse QueryEditor’s attachChoices and NotebookPanel descriptions. Keep EditorActions and validation.
- TemplatePanel create and edit, plain comparisons, empty or filtered placeholders and language switches.
  Extend the existing list. Check keyboard, hover, undo, focus and narrow scrolling against Notes.
- Workspace query copy with live values or duplicate literal keys. Reuse TemplateChoices and ManualCopy.
  Keep CAP-07 feedback. No changes to transfer, removal, confirmation or destructive actions.

## Risks / Trade-offs

Reserved field names now require JSON quoting. Test same-name keys alongside live placeholders.
Avoid retaining stale offers when editing context changes. Never include captured values in suggestions.

## Verification

Firefox fixtures exercised creation, reopening, cancellation and keyboard and pointer insertion in both libraries.
The independent reviewer checked the popup with wrapped descriptions in light and dark appearances at
196, 425 and 610 CSS pixels and forced colours at 990 pixels. The review found an indexed-key editing issue.
The corrected range checks leave complex suffixes alone. Dedicated Core tests cover both indexed and multi-word keys.
Notes keeps its own save status and a separate polite announcement for suggestions.
Only English is shipped. Native extension lifecycle and other translations were outside the fixture checks.
