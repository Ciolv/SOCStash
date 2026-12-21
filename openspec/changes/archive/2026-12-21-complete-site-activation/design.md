<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Consistent site activation

## Context

The earlier ESR probe in `2026-12-07-exact-firefox-site-activation/findings.md` proved that
a same-document navigation can change a path before an injection without changing document identity.

## Goals / Non-Goals

Unify pattern evaluation and recover activation for verified scopes. Keep path, query and port
constraints inactive under BIND-01 §5. No broader fallback and no change to the export format.

## Decisions

1. Reuse canonical expansion from file import. Compare URL path and query using literal segments
   separated by wildcards, retaining case and skipping fragments.
2. Start a single optional request synchronously in the sidebar action. Commit the expanded patterns
   together after the outcome, retaining denied entries and guarding removal during a prompt.
3. Compare registration details against the desired script, remove stale definitions first, then
   activate eligible open documents by document ID. Keep failures visible and avoid retry loops.

## Risks / Trade-offs

Firefox host access may cover more than one entry. Existing grant release checks continue to protect
other patterns. Browser-level verification of a new dispatch primitive would be required before
enabling path-specific capture.
