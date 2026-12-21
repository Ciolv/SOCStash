<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

A table cell can name a header by ID or belong to an explicitly scoped row or column.
The ambiguity rule in CAP-03 applies to both ends of a match.

## Goals / Non-Goals

Support declared one-to-one associations in the bounded discovery walk. Avoid inferred labels,
shared header targets and complex grid reconstruction.

## Decisions

- Index headers once per table during discovery. Prefer an explicit headers reference to scope.
  Preserve stronger structural rules and accessible names. Keep the existing single-target resolver.
- For scope, require a simple grid and an earlier header on exactly one axis. Position alone
  cannot establish a relationship. A link remains part of its single cell.
- Reuse the normal click and chooser paths so a fresh scan validates every save.

## Risks / Trade-offs

- Merged cells can shift grid coordinates. Restrict them to explicit ID associations.
- A partial table scan could hide competing matches. Drop incomplete table results at the scan limit.
