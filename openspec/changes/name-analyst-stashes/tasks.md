<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Stash state and commands

- [ ] 1.1 Extend the stash snapshot with an optional name and creation high-water mark. Write xUnit tests for
  legacy JSON, next-number allocation when the highest stash is absent, and counter preservation across existing
  commands. Use the existing transaction workflow to verify that concurrent creations issue distinct numbers.
- [ ] 1.2 Implement rename by immutable ID and expected name in Core and wire the existing dispatcher route.
  Verify with xUnit that trimming, length, line breaks, blank input, duplicate names, stale targets, no-op saves,
  and controlled activity time behave as specified. Assert that pair data and the active pointer are unchanged
  and run the ArchUnitNET suite.

## 2. Sidebar editing and feedback

- [ ] 2.1 Add localized label double-click and an explicit, keyboard-operable Rename control for each row.
  Verify with bUnit that active and inactive stashes can be renamed, that Enter or Escape restores focus to
  the correct row after reordering, and that invalid input, storage failure, and conflicts preserve draft text
  when appropriate.
- [ ] 2.2 Resolve rename and pair-editor interruptions before performing a sidebar action. Verify with bUnit
  that valid drafts commit first, invalid drafts block the action, ordinary blur saves or reverts as specified,
  and a pointer-triggered action is not accidentally accepted through the blur path.
- [ ] 2.3 Route plain-text display labels into sidebar prompts, action labels, and capture replies. Verify with
  bUnit and TypeScript adapter tests that manual and detected capture use the receiving stash's committed label,
  that unnamed fallback text stays localized, and that duplicate or markup-like names do not affect targeting
  or rendering. Keep single-pair and bulk copy output unchanged.
- [ ] 2.4 Connect the sidebar editor lifecycle to the background rename session. Verify with adapter tests that
  disconnect finalizes the latest input once, completed or canceled edits do not replay, and a close-time
  validation or commit problem is surfaced on reopen without changing the saved name.

## 3. Integrated Firefox verification

- [ ] 3.1 Extend deterministic rendered Firefox workflows to check keyboard and pointer rename at 196 px,
  duplicate labels, focus restoration, cross-view commit and conflict behavior, interrupted actions, and
  upgrade from a seeded snapshot without names. Verify that capture and copy still work after renaming.
- [ ] 3.2 Use a packaged Firefox ESR build and synthetic stashes to verify sidebar close immediately after
  valid and invalid input, cancel followed by close, and visibility after reopening and Firefox restart.
  Check rename with an empty allowlist and capture feedback on an authorized fixture. Record which
  behaviors the packaged run actually verifies and any limits.
