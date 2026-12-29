<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The existing unassigned projection contains pairs with zero memberships. Null section IDs already identify
the parent in field transfers and all sections in disclosure commands.

## Goals / Non-Goals

Provide consistent disclosure and scoped copy and delete actions. Avoid synthetic sub-stash identities,
new template scopes and changes to field ownership or ordering.

## Decisions

Persist parent disclosure and unread flags with each stash. Use dedicated parent commands to distinguish
them from collective actions. Reuse section revisions, capture suppression, Undo and the projection for
unassigned evidence. Keep the parent fixed, reserving grip space without offering a reorder control.
Use the same section heading and icon menu patterns with accessible control targets.

## Risks / Trade-offs

The parent can disappear as fields move. Always show the flat list when no section remains visible.
Guard destructive actions against changed evidence or Notes and preserve linked fields and their sequences.
