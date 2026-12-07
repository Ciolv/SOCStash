<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Packaged Firefox fixture

- [x] 1.1 Build a fixture-only Firefox package and reopen it in the dedicated test profile. Record the browser
  version, package identifier, profile smoke-test result, and which native operations require manual checks.

## 2. Document activation

- [ ] 2.1 Add an observable entry probe and run it on a granted fixture host. Record entry or non-entry for matching
  and nonmatching paths and query variants, both for already-open tabs and for new documents. Verify the matching
  positive control in every run.
- [ ] 2.2 Record whether `CAP-01 §1` is achievable with the tested `BIND-01` approach. If not, capture the
  conflicting cases and the binding decision needed before product capture is proposed.

## 3. Background execution and recovery

- [x] 3.1 Drive fixture-only C# append and select commands with xUnit using seeded stashes and controlled adapters.
  Verify both command orderings route the synthetic pair exactly once and leave the other stash unchanged.
- [ ] 3.2 Invoke the same shared C# rules from a cold Firefox background with the sidebar closed. Force overlap
  between append and selection in both orderings and compare the committed records with the xUnit expectations.
- [ ] 3.3 Interrupt an atomic stash-and-pointer update before commit and after commit but before notification.
  Restart the background and verify the prior state in the first case and the complete update in the second.
  Record whether the active pointer resolves in both cases and rerun the state check across Firefox restart.

## 4. Decision for the first product proposal

- [ ] 4.1 Review the packaged Firefox results together. Record a supported, unsupported, or inconclusive verdict
  for each feasibility question, the evidence behind it, and any blocking decision or missing evidence.
  Include reproduction steps and distinguish automated checks from manual observations.
