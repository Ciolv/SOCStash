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

## Reading the evidence

Open `index.html` in the extracted review bundle. Search for a filename below or filter by area,
appearance or width. The gallery pairs the same fixture in both builds. Select an image to inspect
the original PNG. Full-page captures include offscreen content. Timestamps, focus and scroll positions
can vary between runs. The CSV lists the exact fixture and both paths.

| Area      | Pairs | Examples of states                                                              |
| --------- | ----: | ------------------------------------------------------------------------------- |
| Capture   |   268 | Popup access, selection, highlights, chooser, pending and completed saves       |
| Workspace |   422 | Groups, pinning, inspection, editing, copy, undo, resume, shortcuts, languages  |
| Settings  |   308 | Menu, appearance, sites, retention, resume, groups, pools, imports and exports  |
| Templates |   114 | Startup, management, conflicts, search, eligibility, value picker and clipboard |

Each finding below describes the baseline and a manual check for the revision. The gallery covers
light and dark modes plus selected forced-color cases. For opposite-theme fixtures the leading
theme refers to the page. Browser API responses are controlled, including denied permission,
cancelled file operations, write failures and unavailable tabs.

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

**Resolution.** Notifications cap the key and value previews at 48 code points each. Full capture
and copy data stay intact. A 5 KiB field in the 280 px fixture previously hid 2,836 vertical pixels.
The revised notice fits in 105 px with the destination visible. Chooser previews retain full accessible
names. Highlight edges sit outside text. The popup shows results beside the originating action.
Secondary controls have borders, and save progress and outcomes have distinct cues.

## Workspace

- **W1 · High** `field-menu-196-dark` extends past the edge.
  Resize an open field menu and reach every action.
- **W2 · Medium** `field-menu-380-light` lacks the stash menu's icons.
  Compare copy, edit and delete.
- **W3 · Medium** `new-write-error-380-light` uses bare text.
  Compare creation errors with inline results.
- **W4 · Medium** `edit-Duplicate-380-light` crowds focus and error borders.
  Edit into a duplicate at 196 px.
- **W5 · High** `url-copied-menu-196-light` covers the result of copying the URL.
  Copy with and without clipboard access. Check the message and focus on the menu trigger.
- **W6 · High** `pinned-long-196-light` breaks the stash title into eleven lines.
  Open its menu and check the title has room above the actions.
- **W7 · High** `language-long-380-dark` hides the inherited language behind the pool name.
  Check the selected language, pool and inheritance separately.
- **W8 · Medium** `shortcut-enable-380-light` looks like ordinary workspace text.
  Compare the enable prompt, cancellation and permission denial.
- **W9 · Medium** `workspace-380-light` hides the field menu trigger until hover.
  Find editing actions with the pointer outside the field.
- **W10 · Low** `undo-single-380-dark` gives bulk dismissal more emphasis than Undo.
  Delete one pair and then several. Check individual and bulk actions.
- **W11 · Low** `groups-horizontal-380-dark` wraps timestamps and actions differently on adjacent rows.
  Compare horizontal and vertical groups with pinned and active stashes.
- **W12 · Medium** `groups-vertical-tabs-196-dark` truncates even short keys beside vertical tabs.
  Check that `source.ip` and `user.name` display in full and that a longer key still copies intact.

**Resolution.** Field menus follow the trigger on resize and use the same icon and danger treatments
as stash actions. URL copy closes its menu and restores focus. Long titles can use their own line.
The selector shows the registered language with pool context below. Alerts and shortcut offers have
visible boundaries. Editors and clear confirmations leave space for focus. Undo is the primary action.
The required clear-all control remains available for a single deletion. Narrow summaries start time
and actions on a new line. Group, row and detail markers retain their distinct navigation roles.
Keys in very narrow vertical groups wrap to three lines before truncation.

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
- **P9 · High** `retention-after-group-error-360-dark` leaks a group validation error.
  Leave an invalid group and switch to retention.
- **P10 · High** `general-import-review-360-light` mixes raw language IDs and display names.
  Compare the default and repair text with pool membership before accepting a conflict.
- **P11 · Medium** `pools-cleanup-failed-360-light` reads like a routine cleanup notice.
  Compare a successful cleanup and a failed write.
- **P12 · Medium** `pools-new-196-light` clips the disabled language explanation.
  Create a pool with no members and check the hint before choosing a member.
- **P13 · Medium** `resume-saved-360-light` stretches Save and leaves its result unstyled.
  Compare the same action and validation in retention.
- **P14 · Low** `general-import-success-940-dark` leaves a large gap above the transfer panel.
  Widen Preferences and check the transfer controls beside navigation.

**Resolution.** Errors remain with the relevant form. Editing a pattern clears obsolete validation.
Conflict selectors start undecided in both import paths. Review summaries use registered language
names. Pool explanations can wrap independently of disabled controls. Save and restore buttons,
access actions, warnings and confirmations share styling. Transfers use Import then Export and fit
beside wide navigation.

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

**Resolution.** Placeholder highlights use the current palette and system selection colors in forced
colors. Picker actions, inline feedback and manual copy recovery follow the sidebar conventions.
Closing recovery clears its message. Disabled templates wrap below their name. Loading and recovery
use the system font. The failure panel provides translated reload and dismiss actions with keyboard focus.

## Selected Firefox comparisons

These pairs are also included directly in the repository. Open a screenshot for full detail.

| Fixture      | Baseline                   | Updated                   |
| ------------ | -------------------------- | ------------------------- |
| Notice       | ![Before notice][b0]       | ![After notice][a0]       |
| Highlight    | ![Before highlight][b1]    | ![After highlight][a1]    |
| Chooser      | ![Before chooser][b2]      | ![After chooser][a2]      |
| Popup        | ![Before popup][b3]        | ![After popup][a3]        |
| Field menu   | ![Before field menu][b4]   | ![After field menu][a4]   |
| Pinned title | ![Before pinned title][b5] | ![After pinned title][a5] |
| Restore      | ![Before restore][b6]      | ![After restore][a6]      |
| Pool error   | ![Before pool error][b7]   | ![After pool error][a7]   |
| Picker       | ![Before picker][b8]       | ![After picker][a8]       |
| Recovery     | ![Before recovery][b9]     | ![After recovery][a9]     |

[b0]: ui-audit/notice-before.png
[a0]: ui-audit/notice-after.png
[b1]: ui-audit/highlight-before.png
[a1]: ui-audit/highlight-after.png
[b2]: ui-audit/chooser-before.png
[a2]: ui-audit/chooser-after.png
[b3]: ui-audit/popup-before.png
[a3]: ui-audit/popup-after.png
[b4]: ui-audit/field-menu-before.png
[a4]: ui-audit/field-menu-after.png
[b5]: ui-audit/pinned-title-before.png
[a5]: ui-audit/pinned-title-after.png
[b6]: ui-audit/restore-before.png
[a6]: ui-audit/restore-after.png
[b7]: ui-audit/pool-error-before.png
[a7]: ui-audit/pool-error-after.png
[b8]: ui-audit/picker-before.png
[a8]: ui-audit/picker-after.png
[b9]: ui-audit/recovery-before.png
[a9]: ui-audit/recovery-after.png
