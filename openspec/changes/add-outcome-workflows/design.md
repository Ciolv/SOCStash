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
- Store URL group patterns, preserving unresolved restrictions during transfer.
- Commit bookmark edits through existing stash transactions. Keep reusable templates separate from evidence.
- Include settings in the existing preference review and publication lock.

## Risks / Trade-offs

Block ambiguous substitutions with guidance. Clipboard failures retain manual copy. Each bookmark opens only on request.
