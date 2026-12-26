<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

STAT-01 keeps UTC day counts in the shared stash state independently of individual stash deletion.

## Goals / Non-Goals

Restore counts without exporting captured values, URLs or policy choices in statistics.
Exclude remote sync, merging, autocomplete and importing automatic capture permissions.

## Decisions

Use the same closed, versioned JSON object in both file types. Require UUID group references and opaque
query IDs, with optional template names for matching. Preserve unmatched identifiers for inspection.
Resolve complete imports against reviewed group and template destinations. Never guess based on list order
outside an explicit mapping. Validate before writes and reject ambiguous or invalid data as a unit.
Keep existing counters on missing sections and replace even with an explicit empty history.

## Risks / Trade-offs

- Names may reveal operational context. Warn before export and disclose replacement before import.
- Archived IDs may lack a local counterpart. Keep them separate from local recommendations.
