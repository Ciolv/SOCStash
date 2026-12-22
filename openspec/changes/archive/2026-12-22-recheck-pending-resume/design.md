<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar can open after tab activation or a document commit. Another window can alter
the set of matching investigations while the first sidebar is closed.

## Goals / Non-Goals

Preserve the original match across a delayed connection. Keep the existing banner duration,
record key, suppression rules and activation transaction.

## Decisions

Use the shared retention lookup when the event arrives and when a sidebar consumes it.
Comparing the two IDs prevents substitution without caching private display fields.
Measure the pending deadline from the event so queued work cannot extend the window.
Drop pending matches on host suppression or lost authorization, just like visible banners.

## Risks / Trade-offs

Authorized pages now incur a lookup even without an open sidebar. The lookup shares expiry and
ambiguity handling with immediate delivery and only runs after permission and suppression checks.
