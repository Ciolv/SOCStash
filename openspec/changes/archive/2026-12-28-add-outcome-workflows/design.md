<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Query templates use language escaping. Reports need unformatted values and a single level of notes expansion.

## Goals / Non-Goals

Support portable reports and ordered links. Exclude automatic submission and permission changes.

## Decisions

- Bind per-key occurrences to notebook references using the current displayed order and stable pair sequence.
- Reuse the query library list and file controls. Show captured keys separately from special placeholders.
- Keep the version 1 outcome format and storage keys so the presentation rename does not invalidate libraries.
- Store URL group patterns, preserving unresolved restrictions during transfer.
- Commit bookmark edits through existing stash transactions. Keep reusable templates separate from evidence.
- Keep the existing revisioned setting and storage listener. Reuse preference navigation for the naming option.
- Include settings in the existing preference review and publication lock.

## Risks / Trade-offs

Block ambiguous substitutions with guidance. Clipboard failures retain manual copy. Each bookmark opens only on request.
