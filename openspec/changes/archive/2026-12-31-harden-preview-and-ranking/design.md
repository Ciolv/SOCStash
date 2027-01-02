<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Notes may include arbitrary captured text. The preview formats a small Markdown subset locally.
Grouped suggestions prioritize completeness before the selected language and usage.

## Decisions

- Use nonbacktracking expressions with a finite timeout. Treat a timeout as an unmatched pattern
  and let Razor encode the remaining text. Keep the saved notebook and clipboard output independent.
- Return completeness and the partial match fraction together. For a template with no preferred body,
  choose the best eligible result using the same two criteria. Keep malformed bodies incomplete.

## Risks

Very long lines may retain literal Markdown. Check that later lines render and markup stays inert.
Test ranking with duplicates, multiple languages and no fields.
