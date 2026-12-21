<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Exact URL ownership permits distinct queries at one path. GRP-01 deliberately ignores query strings.

## Goals / Non-Goals

Offer safe activation from a matching page without opening the sidebar or broadening access.
Leave URL storage, group matching and the settings transfer document to their existing owners.

## Decisions

- Refuse ambiguous keys to avoid choosing the wrong investigation.
- Recheck eligibility inside the stash transaction after pruning. Never send pairs or saved URLs into a page.
- Correlate committed documents and tab activations with authorized instrumentation ports.
- Keep tab exclusions in session storage and persistent preferences in local storage.

## Risks / Trade-offs

Lost ports or inaccessible documents drop offers. Do not retry. Prefer dropping the banner when there
is no room away from page controls. A host suppression applies to that host only.
