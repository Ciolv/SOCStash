<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Stash grouping

- [x] 1.1 Extend the bUnit stash tests to check that only the active row owns pairs or the empty message.
  Render the details inline and verify they follow the committed active selection after switching or creation.
  Preserve stored pair order, stash ordering, and the existing commands and metadata.
- [x] 1.2 Style the stash summary and inline details as one group, with New stash at the heading.
  Extend the rendered sidebar fixture to verify long selectable pairs reflow without horizontal overflow
  and keyboard activation shows the correct row's details.

## 2. Managed sites grouping

- [x] 2.1 Place a labelled Managed sites section below Stashes and group the existing add form, feedback,
  and entries within it. In bUnit, verify each pattern is not a heading and owns its localized status
  and actions, including recovery only for eligible states. Preserve existing permission and removal behavior.
- [x] 2.2 Style compact entry groups with wrapping patterns and controls. In the rendered sidebar fixture,
  verify section order, reflow with a long URL and localized labels, and keyboard access to site controls.

## 3. Firefox sidebar integration

- [x] 3.1 Check the packaged extension in the dedicated Firefox ESR test profile at its minimum sidebar width.
  Verify both sections remain distinct and reachable, focus is visible and distinct from active state, switching
  or creating a stash reveals only its own details, and site controls remain attached to their entries.
