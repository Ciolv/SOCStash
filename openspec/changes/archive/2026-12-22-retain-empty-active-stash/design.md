<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Expiry runs before stash operations. Firefox uses the earliest eligible deadline to refresh an open sidebar.

## Goals / Non-Goals

Preserve the active empty record across idle periods, interactions and restart.
Keep the existing rules for inactive, populated and pinned stashes.

## Decisions

Use current pair count and active identity to determine eligibility in one shared predicate.
Do not reset activity merely to keep an empty stash. Capturing a pair starts a fresh idle period.
Switching away subjects the old stash to the normal cutoff at the next evaluation.

## Risks / Trade-offs

Metadata on an active empty stash can now outlive the configured duration. Explicit deletion still works.
An overdue exempt deadline must never trigger repeated sidebar refreshes.
