<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The sidebar reads a profile-wide snapshot. Firefox URL matching is already needed by activation.

## Goals / Non-Goals

Keep settings portable and derive membership for each snapshot. Never edit stashes or request host access.

## Decisions

Reuse the activation matcher in TypeScript. Pass only IDs and creation URLs to the projection.
Keep group identities stable through pattern edits. Let Blazor order the projection by pin and activity.
Serialize settings edits with Web Locks and refresh other sidebars on local storage changes.
Include retention and resume preferences in a separate settings export to keep allowlist transfer unchanged.

## Risks / Trade-offs

Overlapping patterns require deterministic precedence. Test broad and narrow matches together.
Show duplicate aliases with their patterns so the analyst can distinguish them.
