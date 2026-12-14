<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Clipboard text

- [ ] 1.1 Add xUnit cases for the literal single-pair format and exact bulk output. Cover position order after
  renumbering, repeated keys, embedded LF and tabs, leading zeros, separator text, and no added trailing LF.
  Implement the Core formatter and verify the Core and ArchUnitNET suites pass.

## 2. Sidebar behavior

- [ ] 2.1 Add the localized action to the active stash's inline details and bind it to that stash's ID.
  Verify with bUnit that loading, empty, inactive, and stale controls cannot write and a current target uses
  only its latest applied committed pairs. Assert that copying sends no stash mutation and leaves drafts out.
- [ ] 2.2 Route single-pair and bulk text through the existing panel writer and share the copy feedback lifecycle.
  Verify with bUnit that bulk copy writes once, reports singular and plural counts from the captured payload,
  waits for clipboard completion, reports failure without retry, and expires successful feedback on controlled time.
  Cover out-of-order completion across copy actions and run the existing single-pair component tests.
- [ ] 2.3 Cancel queued single-pair pointer copies when the bulk button is activated. Extend the Vitest adapter
  suite using fake timers to prove that earlier clicks cannot write later and subsequent pair gestures still work.

## 3. Firefox workflows

- [ ] 3.1 Verify the integrated flow on deterministic rendered Firefox fixtures at 196 px with no configured sites.
  Use keyboard activation, switch stashes and inspect an inactive one, and verify exact clipboard text, focus,
  failure feedback, and native text selection. Confirm the active stash and activity time are unchanged by copying.
- [ ] 3.2 Use a packaged Firefox ESR build with synthetic captures to verify the native sidebar action.
  Paste into a separate plain-text field without substituting a clipboard writer. Check literal output, count
  feedback, empty-state availability, and unchanged host selection. Record the setup, result, and any limits.
