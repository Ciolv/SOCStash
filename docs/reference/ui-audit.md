<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox interface audit

## Scope and method

This register covers extension-owned UI rendered in Firefox with synthetic alert data.
It uses the same green accent, surfaces, focus rings and spacing as the sidebar and capture prompt.
High priority means an action, result or error can be hidden or misleading. Medium means the control or
outcome is harder to distinguish. Low means a visual refinement with a working alternative.

The baseline combines main at `833f0bb` with the pending capture, host, divider and notification fixes
from PRs #62 through #65. The review bundle groups screenshots by area and phase.
Search the gallery for the filename stem in each row. Names include the width in CSS pixels and theme.
Widths include 196 px for the sidebar, 240 px for the popup and 280 px for page overlays.
Use light and dark themes, Tab through actions and repeat after resizing.

The audit uses actual extension controls with test adapters for storage, permissions, clipboard and failures.
It includes representative combinations of input values and view sizes. Native Firefox menus, permission sheets,
file pickers and OS dialogs belong to their respective platforms. The runtime failure fixture reveals the
existing Blazor fallback panel while startup is paused.

## Capture and popup

- **C1 · High** `light-280-detected-5k` hides the stash below the message.
  Save 5 KiB. Check the destination and data.
- **C2 · High** `forced-320-highlight` crosses the first letter.
  Hold Ctrl. Check edges and click through.
- **C3 · Medium** `dark-280-chooser-5k` fills the chooser with one value.
  Tab to later fields and check the title.
- **C4 · Medium** `light-304-popup-open-failed` puts failure under Enable.
  Reject each action separately.
- **C5 · Medium** `dark-240-popup-unavailable` has a caption-like action.
  Identify secondary controls without hover.
- **C6 · Medium** `light-280-detected-failed` resembles success.
  Compare save, duplicate and failure cues.
- **C7 · Low** `dark-280-manual-pending` only dims buttons.
  Delay a save and check busy feedback.

## Workspace

- **W1 · High** `field-menu-196-dark` extends past the edge.
  Resize an open field menu and reach every action.
- **W2 · Medium** `field-menu-380-light` lacks the stash menu's icons.
  Compare copy, edit and delete.
- **W3 · Medium** `new-write-error-380-light` uses bare text.
  Compare creation errors with inline results.
- **W4 · Medium** `edit-Duplicate-380-light` crowds focus and error borders.
  Edit into a duplicate at 196 px.

## Preferences

- **P1 · High** `pools-save-error-360-dark` adds a second stash error.
  Fail a save, then change category.
- **P2 · High** `groups-import-review-360-light` suggests a decision before one exists.
  Check the initial choice.
- **P3 · Medium** `sites-query-hint-360-dark` retains an old error.
  Correct a rejected pattern.
- **P4 · Medium** `sites-overview-360-light` wraps short access actions.
  Check labels and long hosts.
- **P5 · Medium** `retention-saved-360-light` puts plain feedback above the card.
  Compare save and failure.
- **P6 · Medium** `resume-overview-196-dark` has unmarked restore actions.
  Check boundaries and focus.
- **P7 · Medium** `appearance-save-error-360-dark` looks like a hint.
  Simulate storage failure.
- **P8 · Low** `general-overview-360-light` reverses transfer order.
  Compare standalone import and export.

## Query templates and startup

- **T1 · Medium** `16-choose-values` uses bright yellow marks and plain actions.
  Compare partial and ready states.
- **T2 · Medium** `08-saved` and `31-blank` look like ordinary paragraphs.
  Check success and rejection cues.
- **T3 · Medium** `33-clipboard-denied` and `42-read-error` lack clear actions.
  Check Close and Retry.
- **T4 · Medium** `39-frequent-196` squeezes retired names into fragments.
  Check narrow disabled rows.
- **T5 · High** `41-runtime-error-fixture-196-dark` has pale text on yellow.
  Check reload and dismiss by keyboard.
- **T6 · Low** `40-startup` inherits a serif face.
  Compare loading and sidebar text.
