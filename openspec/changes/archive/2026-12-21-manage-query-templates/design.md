<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar already owns a refreshable stash snapshot. Language context comes from the language pool feature.

## Goals / Non-Goals

Keep imports and rendering deterministic. Never run queries or persist resolved data.

## Decisions

- Keep validation, placeholders, formatting and merge decisions in Core for independent tests.
- Persist the library in one IndexedDB record. Compare revisions in a write transaction to reject stale views.
- Notify other open views by BroadcastChannel. Recheck the library and stash on activation and confirmation.
- Use Firefox downloads completion events for export before deletion. Request permission only on demand.

## Risks / Trade-offs

Whole-library writes trade throughput for atomicity. Import retains complete source strings in memory.
A denied downloads permission must keep affected sources available.
