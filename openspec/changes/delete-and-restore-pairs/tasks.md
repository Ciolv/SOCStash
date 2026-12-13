<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Reconcile ordering and shared rules

- [x] 1.1 Update `CAP-07 §3, §5` for sequence-based undo and duplicate replacement, and review consistency
  with the pair-removal spec.
- [x] 1.2 Add controlled-time xUnit tests and shared commands for delete, clear, and sequence-ordered restore,
  including independent out-of-order undo, metadata, counters, activity, and stale state.
- [x] 1.3 Test and implement atomic replacement of a recaptured duplicate on undo, preserving the original metadata
  and consumed counter, and retain final duplicate-resolution deletion behavior.

## 2. Durable Firefox binding

- [x] 2.1 Extend the dispatch and transactional adapter for deletion, clearing, and restoration, verifying committed
  snapshots, conflict handling, rollback, and cross-view change notifications with adapter tests.
- [x] 2.2 Verify confirmed clear rechecks the affected contents in the transaction and reports conflicts or failures
  without claiming success, using deterministic transaction tests.

## 3. Sidebar actions and feedback

- [x] 3.1 Add localized, keyboard-accessible removal and clear controls for all visible stashes, including edit
  interruption handling and destructive confirmation, verified with bUnit tests.
- [x] 3.2 Implement independent transient undo toasts, stacking, overflow expansion, dismissal, and pause/reset
  timing, verified with controlled-time component tests.
- [x] 3.3 Verify failures, stale actions, view closure, and cross-view refresh with component and adapter tests.

## 4. Integrated verification

- [x] 4.1 Exercise delete, undo in different orders, recapture replacement, and confirmed clear in deterministic
  browser workflows, including keyboard use and Firefox minimum sidebar width.
- [x] 4.2 Run the affected shared, sidebar, adapter, browser, and architecture checks and record results and any
  packaged Firefox verification limitations in the change.

## Verification

| Check                                                              | Result                                                                       |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `dotnet test --no-restore`                                         | 63 passed: 29 Core, 28 Sidebar, and 6 ArchUnitNET tests                      |
| `npm run test:unit`                                                | 23 passed, including adapter notification and rejection checks               |
| `npm run test:browser -- --workers=2`                              | 22 passed, including real IndexedDB rollback and sidebar workflows at 196 px |
| TypeScript build, ESLint, Prettier, and strict OpenSpec validation | Passed                                                                       |

The browser suite passed with two workers after one sidebar-startup timeout during a concurrent publish.
The removal workflows passed on both runs.

The freshly published, unsigned package was temporarily installed in a clean profile on Firefox ESR 153.8.0.
The native sidebar passed delete, undo, close and reopen without a pending undo, and confirmed irreversible clear.
The native smoke did not verify signed installation or persistence across a full browser restart.
