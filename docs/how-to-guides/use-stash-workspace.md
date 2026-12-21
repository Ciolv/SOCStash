<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Work with investigations in the sidebar

## Start or switch investigations

The name at the top identifies where new captures go. Use **New stash** (+) to start immediately.
If a retained stash already owns the active tab's authorized URL, SOCStash switches to that stash.

Open the name dropdown to see the grouped list. Select a group to browse its stashes.
Use the eye beside another stash to inspect its fields without changing the capture target.
Choose **Activate** to switch investigations. Press Escape to close the list.

## Copy, edit or remove a captured field

Click a name to copy the name, or a value to copy its full text. Use **Copy pair** beside the row
to copy both as `name: value`. With the row focused, Ctrl+C (Cmd+C on macOS) also copies the pair.
Selecting text first lets you copy just that selection.

Double-click a name or value to edit it, or focus the field and press F2.
Press Enter to save, Escape to cancel or Tab to save and move to the next field.

Right-click a row or choose **Field actions** (⋮) to open the menu. Shift+F10 also opens it.
Choose **Delete pair** to remove the pair immediately. Use **Undo** in the brief notification to restore it.

## Manage a stash

Choose the ellipsis beside **New stash** to manage the active investigation. To manage another stash,
open the switcher and use that stash's ellipsis. **Rename** accepts a new name with Enter. Escape cancels.
See [Keep an investigation stash](keep-an-investigation-stash.md) for pinning and URL actions.

**Clear all pairs** leaves the investigation intact. **Delete stash** removes the entire investigation.
Both require confirmation and are permanent. Deleting the active stash creates a fresh empty capture target.
For another stash, inspect its fields first to reveal URL and clear actions.

## Choose a query language

In **Query templates**, open the language selector to override this stash's language or reset its choice.
Templates appear above the captured fields when the sidebar is narrow and beside them at wide widths.
Use **Copy all** by the fields to copy every active pair.
