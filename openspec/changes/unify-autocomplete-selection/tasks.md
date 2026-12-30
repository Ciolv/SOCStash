<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared completion

- [x] 1.1 Share mouse and keyboard selection, active descendant and acceptance with stale-choice checks.
- [x] 1.2 Reuse the menu surface and distinguish Notes tokens from descriptions.
- [x] 1.3 Preserve Query source native undo across input renders.

## 2. Verification and guidance

- [x] 2.1 Check Notes captures and live placeholders in Firefox, including focus, Enter, dismissal and undo.
- [x] 2.2 Check Query source in Firefox, including mouse, arrows, insertion, dismissal and native undo.
- [x] 2.3 Compare narrow and wide layouts, light and dark themes and long translations against the menu.
- [x] 2.4 Update both guides, screenshots and UI patterns. Record independent review and verification gaps.
- [x] 2.5 Validate the delta specs and run .NET, TypeScript and CSS checks.

## Verification evidence

- Notes and Query source use the same selection and acceptance handlers. Vitest checks the active descendant,
  switching between input methods, free Enter, composition, focus loss and stale choices.
- The independent visual review found no blocking issues in either editor. An additional Firefox check used a
  synthetic German description in Notes at 196 and 990 pixels in dark mode and 610 pixels in light mode.
  The description wrapped without horizontal overflow. Hover followed by Enter inserted the expected token.
- The checks use fixture data. Screen reader announcements and a full translated build remain unverified.
- Firefox passed the capture, live placeholder, caret placement and query completion workflows in focused runs.
  The live placeholder test centers Notes before checking placement. It passed in isolation after a reload
  timed out under concurrent load. Query source restored the original prefix on undo and the completed text on redo.
- All 587 .NET tests, eight focused Vitest tests, TypeScript checks and CSS checks passed.
