<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The local library, review and copy flows currently depend on one language per name.

## Goals / Non-Goals

Keep one identity for search, ranking and review. Provide local feedback without executing a query,
sending source to Kibana or guaranteeing acceptance by a specific server.

## Decisions

- Store a nonempty collection of distinct language bodies under one name. Apply size and placeholder
  rules independently. Normalize legacy local records on read and version the nested transfer document.
- Resolve eligibility in Core. A missing match requires an explicit choice to avoid unintended dialect
  changes. Recheck context before writing. Retain the selected body's formatter throughout resolution.
- Reuse the placeholder parser for analysis and substitution. Render escaped tokens alongside a native
  editable control. Keep warnings transient so imports and later copies preserve the authored source.

## Risks / Trade-offs

A local syntax checker can miss errors or reject valid extensions. Identify the affected location
and support explicit override. A storage change can leave multiple sidebars out of sync. Retain
revision checks and compare bodies by value, independent of order.
