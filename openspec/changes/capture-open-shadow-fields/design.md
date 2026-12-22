<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

A document walker and mutation observer stop at shadow boundaries. Focus is retargeted to each host.

## Goals / Non-Goals

Support accessible nested open roots within authorized top-level documents. Exclude frames, closed roots,
opaque widgets and extension-owned UI. Leave permission and storage behavior unchanged.

## Decisions

Walk each open tree with one shared time, depth and node budget. Resolve label IDs inside the owning tree
and consider the visibility of ancestor hosts. Observe discovered roots with the existing observer while
highlighting. Exclude extension surfaces to avoid feedback loops.

Follow the focused element through open roots and reject selection ranges with inaccessible ancestors.
Read the browser selection directly without mutating page trees or patching browser APIs.

## Risks / Trade-offs

A root attached to an existing host without an observable mutation may be found only on the next scan.
Browser-exposed ranges determine which text can be selected across boundaries.
