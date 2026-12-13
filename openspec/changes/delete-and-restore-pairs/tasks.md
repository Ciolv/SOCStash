<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Reconcile ordering and shared rules

- [ ] 1.1 Update `CAP-07 §3, §5` for sequence-based undo and duplicate replacement, and review consistency
  with the pair-removal spec.
- [ ] 1.2 Add controlled-time xUnit tests and shared commands for delete, clear, and sequence-ordered restore,
  including independent out-of-order undo, metadata, counters, activity, and stale state.
- [ ] 1.3 Test and implement atomic replacement of a recaptured duplicate on undo, preserving the original metadata
  and consumed counter, and retain final duplicate-resolution deletion behavior.

## 2. Durable Firefox binding

- [ ] 2.1 Extend the dispatch and transactional adapter for deletion, clearing, and restoration, verifying committed
  snapshots, conflict handling, rollback, and cross-view change notifications with adapter tests.
- [ ] 2.2 Verify confirmed clear rechecks the affected contents in the transaction and reports conflicts or failures
  without claiming success, using deterministic transaction tests.

## 3. Sidebar actions and feedback

- [ ] 3.1 Add localized, keyboard-accessible removal and clear controls for all visible stashes, including edit
  interruption handling and destructive confirmation, verified with bUnit tests.
- [ ] 3.2 Implement independent transient undo toasts, stacking, overflow expansion, dismissal, and pause/reset
  timing, verified with controlled-time component tests.
- [ ] 3.3 Verify failures, stale actions, view closure, and cross-view refresh with component and adapter tests.

## 4. Integrated verification

- [ ] 4.1 Exercise delete, undo in different orders, recapture replacement, and confirmed clear in deterministic
  browser workflows, including keyboard use and Firefox minimum sidebar width.
- [ ] 4.2 Run the affected shared, sidebar, adapter, browser, and architecture checks and record results and any
  packaged Firefox verification limitations in the change.
