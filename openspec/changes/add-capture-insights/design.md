<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Local group history

## Context

The background serializes stash writes. Only authorized document instruments can supply visible candidates.

## Goals / Non-Goals

Keep group counts across stash removal, respect capture permissions and make rules inspectable.
No cross-device sharing, transfer of statistics, or reading hidden data.

## Decisions

Persist daily UTC buckets and group rules in the existing stash database for atomic updates.
Scope deduplication digests and editable alert names to individual stashes.
Use the existing URL group resolver, resume identity, template parser and capture commands.
Only return eligible field names and a transient plan identifier to authorized documents.

## Risks / Trade-offs

Daily granularity rounds retention to UTC dates. Multiple alerts can make attribution ambiguous.
Leave uncertain activity unassigned. Recheck foreground access and the active record on batch commit.
