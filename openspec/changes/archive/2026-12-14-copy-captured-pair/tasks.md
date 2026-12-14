<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Confirm Firefox pointer feasibility

- [x] 1.1 Check supported extension APIs and observe trusted event ordering in the packaged Firefox ESR sidebar
  at default and non-default system double-click settings. Record the supported timing signal or the gap and
  reproduction in findings. Use these findings to inform the revised `USE-02 §6` timing contract.

## 2. Add the clipboard action and keyboard path

- [x] 2.1 Resolve one visible committed pair, build its plain-text payload, and wire it to a panel-only clipboard
  adapter with the manifest permission from `BIND-02 §7`. Test with a controlled writer that an edited pair
  copies from committed data, same-key pairs remain distinct, and whitespace, leading zeros, and placeholders
  stay unchanged. Assert that copying does not dispatch a stash mutation or change last activity.
- [x] 2.2 Route the platform copy shortcut only for a focused pair without a text selection. Use deterministic
  rendered Firefox tests to verify immediate copy and native handling for a text selection and an active editor.
  Verify that the existing Delete shortcut remains intact.
- [x] 2.3 Add localized success and failure feedback. Cover resolved and rejected writes, no automatic retry,
  unchanged focus, and feedback dismissal with bUnit and controlled time. Verify that pending undo stays
  available and that late results cannot replace newer feedback.

## 3. Add pointer copy with the fixed delay

- [x] 3.1 Connect key and value click arbitration to the same copy action. With a controlled browser
  clock, verify one write after the fixed window, cancellation at the second press, and no deferred
  write after the target is edited, removed, hidden, or disposed.
- [x] 3.2 Use rendered Firefox fixtures to verify identical writes from either field and no app write on a
  double-click within the copy window, a selection drag, or a row-control click. Check that double-click
  still opens the editor.

## 4. Verify the integrated sidebar

- [x] 4.1 Run the rendered Firefox editing, removal, and copy workflows at 196 px with an empty allowlist.
  Verify copy from active and inspected inactive details, full output despite visual truncation, and no
  change to the active stash. Run the existing architecture tests to check inward dependencies.
- [x] 4.2 In a dedicated packaged Firefox ESR profile, paste into a plain-text editor to verify actual
  keyboard writes. Verify that editing and selection preserve a sentinel clipboard value except when
  the user explicitly invokes native copy. Record checks and gaps in findings without treating an
  injected writer as proof of the native binding.
- [x] 4.3 Verify a delayed pointer write in a packaged Firefox ESR sidebar using real clipboard paste.
  Exercise native editing within the cancel window and record the known timing limitation in findings.

## Workflow follow-up

- At archive, update the [coverage index] only for the clauses verified by delivered behavior.

[coverage index]: ../../../../docs/reference/requirement-coverage.md
