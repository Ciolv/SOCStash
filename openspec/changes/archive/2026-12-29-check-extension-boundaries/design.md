<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0001 separates Firefox bridges from business logic. CAP-01 requires runtime host grants.

## Goals / Non-Goals

Catch unreviewed privilege and adapter dependencies locally. Leave lifecycle testing to Firefox under ADR 0005.

## Decisions

Use Vitest with the existing TypeScript transpiler and DOM parser. Inspect runtime imports after type erasure,
including re-exports. Limit cross-feature edges and check lazy imports too. Extract group selection from group settings
and template storage from sidebar bindings to remove the two cycles detected in the existing code.
Resolve script resources against authored inputs so stale build output cannot hide missing files.

## Risks / Trade-offs

Explicit dependency rules and permissions need review as capabilities change. Source checks cannot verify
the final package or how Firefox grants permissions.
