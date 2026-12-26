<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Local group history

## Context

The background serializes stash writes. Only authorized document instruments can supply visible candidates.

## Goals / Non-Goals

Keep group counts across stash removal, respect capture permissions and make rules inspectable.
Exclude background synchronization and hidden data. STAT-06 covers explicit statistics transfer.

## Decisions

Persist daily UTC buckets and group rules in the existing stash database for atomic updates.
Scope deduplication digests and editable alert names to individual stashes.
Use the existing URL group resolver, resume identity, template parser and capture commands.
Only return eligible field names and a transient plan identifier to authorized documents.
Use a separate Capture assistance page alongside managed sites. Reuse an accessible named-item list in
preferences and the collapsed alert editor. Keep the existing group save and alert concurrency checks.

## Risks / Trade-offs

Daily granularity rounds retention to UTC dates. Multiple alerts can make attribution ambiguous.
Leave uncertain activity unassigned. Recheck foreground access and the active record on batch commit.
