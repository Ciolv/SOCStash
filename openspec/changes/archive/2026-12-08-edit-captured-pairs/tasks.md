<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared edit rules

- [x] 1.1 Add controlled-clock xUnit tests for valid edits, normalization, limits, duplicates, metadata,
  activity, and independent stashes, then implement the shared edit command until they pass.
- [x] 1.2 Add tests for duplicate-resolution deletion, contiguous positions, unchanged sequences and counter,
  and stale or missing pairs, then implement atomic conflict-aware resolution until they pass.
- [x] 1.3 Add compatible modification metadata and verify pre-change serialized state reads and round-trips
  without losing captured data.

## 2. Firefox transactions and sidebar

- [x] 2.1 Extend the command dispatch and transactional adapter for edits and duplicate resolution, verifying
  atomic commits and stale concurrent requests with deterministic adapter tests.
- [x] 2.2 Implement localized field editors and accessible entry, save, cancel, validation, and duplicate
  actions, verified by bUnit behavior tests and keyboard-accessible labels.
- [ ] 2.3 Implement ordered wrapping traversal and coordinate focus loss and stash actions, verified by bUnit
  tests for valid, invalid, duplicate, failed, and pending saves.
- [x] 2.4 Verify narrow-width reflow, focus visibility, selection, and keyboard operation with deterministic
  browser-rendered workflows, including multiple sidebar snapshots and failed writes.

## 3. Integrated verification

- [ ] 3.1 Exercise packaged Firefox ESR edit, close, reopen, restart, and competing-window workflows on fixtures,
  recording observed results and any teardown limitations in a findings artifact.
- [x] 3.2 Run relevant Core, sidebar, architecture, TypeScript, and browser checks, documenting commands and
  outcomes and correcting regressions before review.
- [x] 3.3 Update relevant user-facing documentation for editing and verify that it reflects delivered behavior
  and any observed limitations.

## Workflow follow-up

- Review and update requirement coverage from verified evidence when archiving this change.
