<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The sidebar uses managed components, a transactional stash store and browser-local group settings.

## Goals / Non-Goals

Allow analysts to share a pool across URL groups while keeping personal stash choices local to each stash.
Keep query formatting and template editing independent.

## Decisions

- Store pool IDs and assignments together in settings for atomic deletion and import. Names can change.
- Use the Kibana family of query languages as the initial registry. Compare IDs and show registered labels.
- Reconcile unavailable members before display. Check each stash against the pool selected by its current URL.
- Store only explicit overrides in the existing stash transaction. Derive defaults at read time.
- Review imports against a snapshot. Resolve ID matches first so a rename can free a name for a new pool.

## Risks / Trade-offs

Settings and stash data have separate storage lifetimes. Ignore invalid choices immediately and retry cleanup
when refreshing a view. Keep the override independent from expiry and preserve unrelated stash fields.
