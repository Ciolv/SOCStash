<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

TemplatePanel currently renders all eligible actions, settings, import review and the occurrence picker.
The sidebar shell and stash header are changing concurrently. Existing TPL-01 §4 and TPL-02 §2
describe an unbounded alphabetical presentation and must be revised with this change.

## Goals / Non-Goals

Preserve active-pool checks, source validation, conflict review and clipboard fallback. Exclude syntax
highlighting, semantic search, usage telemetry and persistent statistics.

## Decisions

- Keep one TemplatePanel and its existing library observer. The shell switches between workspace and
  settings regions, keeping drafts alive and avoiding duplicate listeners. Render the existing stash
  language selector beside the heading. The selector does not replace pool membership checks.
- Use successful clipboard writes in the current sidebar to rank shortcuts. Local counters avoid
  storing analyst history in template sources or exports. Initially alphabetical order breaks all ties.
- Give exact matches priority so every eligible source can be reached by name. Keep a separate
  management filter and an unfiltered export path to avoid losing selected entries.
- Preserve localized accessible names, use native controls and apply shared green theme tokens.

## Risks / Trade-offs

- Reranking can move focus. Key rows by template and check keyboard behavior.
- Closing the sidebar resets usage. This is a deliberate privacy trade-off.
- Hidden settings must not interfere with workspace input. Cover both routes in browser tests.
