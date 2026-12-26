<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## 1. Stash notebook

- [x] 1.1 Test and implement Core references, automatic conversion and sequence-preserving edits.
- [x] 1.2 Save notes and verify version checks, activity and protected removals in transaction tests.
- [x] 1.3 Document WF-01, CAP-07, STASH-07 and the affected code paths.

## 2. Editor

- [x] 2.1 Integrate editing, insertion, undo, safe preview and copy. Verify with rendered tests.
- [x] 2.2 Verify removal warnings, including clear, invalid references, restoration and persistence.
- [x] 2.3 Update the analyst guide with the tested controls and examples.

## 3. Integration

- [x] 3.1 Run .NET, architecture, Vitest, Firefox workflows and strict OpenSpec validation.

## 4. Notes controls

- [x] 4.1 Verify the initial disclosure state, collapse, preview and save status in component tests.
- [x] 4.2 Align controls with the workspace, keep Notes directly below Analysis templates and update WF-01.
- [x] 4.3 Check reflow, keyboard access and themes in Firefox. Refresh guides and screenshots.

## 5. Capture suggestions at the caret

- [x] 5.1 Share typed completion behavior with query templates. Preserve the explicit picker and sequence binding.
- [x] 5.2 Verify placement, keyboard, pointer and dismissal in Firefox. Update WF-01, the guide and screenshot.

## 6. Removal warnings

- [x] 6.1 Identify the referenced field and distinguish inspected stashes from the active stash.
- [x] 6.2 Check narrow Firefox layouts, cancellation, confirmation and clear-all behavior. Update WF-01.

## 7. Special placeholders in Notes

- [x] 7.1 Share live placeholders with analysis templates and distinguish them from numbered captures.
- [x] 7.2 Verify filtering, empty stashes, overlapping names and dynamic resolution in automated tests.
- [x] 7.3 Update WF-01, the code map, guides and screenshot. Validate the revised change.
