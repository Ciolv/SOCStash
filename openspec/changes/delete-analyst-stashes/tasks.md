<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared deletion rules

- [x] 1.1 Drive the Core deletion command with xUnit and controlled time. Verify inactive and active deletion
  for empty, populated, and pinned stashes, including the last stash and a legacy state without a number counter.
  Assert that surviving stashes are untouched and only active deletion creates a fresh active stash.
- [x] 1.2 Cover confirmation conflicts and missing targets in Core tests. Verify that same-count pair edits,
  rename, pin changes, and active-status changes cannot make a stale confirmation destructive.

## 2. Firefox command and durability

- [x] 2.1 Route the typed sidebar command through stash dispatch and retention without changing existing pair
  commands. Verify the reply records only a committed deletion and indicates replacement creation when applicable
  with focused dispatcher tests. Run ArchUnitNET to verify the inward dependency boundary.
- [x] 2.2 Extend the deterministic IndexedDB workflow tests to exercise an aborted write, a racing capture,
  expiry before confirmation, and two competing deletions. Assert no partial pointer, unintended deletion,
  stale resurrection, or duplicate replacement, and confirm the next capture uses the committed active stash.

## 3. Sidebar confirmation and refresh

- [x] 3.1 Add localized deletion and confirmation controls distinct from Clear pairs. Use bUnit to verify target
  label and count, no undo, safe initial focus target, Cancel and Escape, error feedback, and replacement feedback.
- [x] 3.2 Preserve a target draft through confirmation and discard it only after commit. Cover valid and invalid
  field drafts, target rename drafts, cancel, storage failure, and the normal interruption path for a different stash
  with bUnit and rendered editor tests as appropriate.
- [x] 3.3 Reuse removed-stash cleanup across sidebars. Use rendered Firefox fixtures to verify keyboard operation at
  196 px with no host grant, no horizontal overflow, stale dialog and pair undo invalidation, pending copy cleanup,
  and focus recovery without disturbing another stash's controls.

## 4. Integration verification

- [x] 4.1 Run the affected Core, sidebar, and rendered Firefox regression suites. In a dedicated packaged Firefox
  ESR profile, delete an inactive pinned stash and the active stash, check another open view, close and reopen,
  then restart. Verify the replacement, the next capture target, and persistence. Record findings and limits.
