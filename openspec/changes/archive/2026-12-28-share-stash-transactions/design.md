<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The IndexedDB transaction needs a synchronous answer before the browser closes its write window.

## Goals / Non-Goals

Expose the same C# operation to any host. Preserve all existing command names, outcomes and database keys.

## Decisions

- A Core workspace processor composes stash and language operations with a supplied clock.
  Keep JSON serialization and JavaScript exports at the edge.
- Keep Promise sequencing and session storage in TypeScript to avoid asynchronous interop inside browser callbacks.
  Each operation queue owns its own tail. Each editor owns its recovery key and policy.

## Risks / Trade-offs

Regression tests must cover read-only operations, expiry boundaries, rejected writes and rapid sidebar reopen.
