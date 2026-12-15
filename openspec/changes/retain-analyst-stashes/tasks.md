<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared stash rules

- [x] 1.1 Add persistent pin state and explicit pin/unpin commands. Use controlled-time xUnit tests for
  legacy defaults, idempotency, activity, retained contents, clear/delete, and activation independence.
- [x] 1.2 Add retention evaluation and active replacement. Use controlled-time xUnit tests for the cutoff,
  pinned exemption, settings changes, unreused legacy numbers, and activity and non-activity rules.

## 2. Firefox persistence and command routing

- [x] 2.1 Apply retention inside the existing IndexedDB transaction for reads, targeted commands, and both
  capture modes. Verify stale targets, legacy deserialization, post-commit feedback, and abort/retry with
  dispatcher and transaction tests.
- [x] 2.2 Persist and validate the extension-wide duration, order setting saves with stash evaluation, and
  route activation UI interactions through evaluation without granting data access to host pages. Use Vitest
  to verify bounds, invalid stored values, failure behavior, sender restrictions, and ordering.

## 3. Sidebar interaction

- [x] 3.1 Add localized keyboard-operable pin and retention controls. Use bUnit to verify accessible state,
  pinned-first ordering, focus, form validation, and commit and failure feedback. Document how to retain a
  stash and what happens to previously saved stashes in user-facing guidance.
- [x] 3.2 Refresh open views at expiry and on wake, and reconcile stale rows, drafts, undos, and copies
  without retargeting. Exercise deadline refresh and stale actions with bUnit and Vitest, including native
  clipboard precedence and no clipboard write for an expired target.

## 4. End-to-end verification

- [x] 4.1 Run deterministic Firefox Playwright workflows for two-view updates, a setting decrease, expired
  active replacement in each capture path, unaffected pinned stashes, and keyboard reflow at 196 px.
- [x] 4.2 Run the ArchUnitNET suite and a packaged Firefox ESR profile smoke covering restart after idle,
  pin and setting persistence, capture recovery, and absence of expiry notices. Record verified behavior
  and remaining coverage gaps for archive review.
