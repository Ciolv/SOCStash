<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Work with investigations in the sidebar

## Start or switch investigations

The name at the top identifies the active stash. **New stash** (+) creates one or switches to the stash
that already has the current URL.

Open the name dropdown. Browse groups or choose the eye beside a stash to inspect its fields.
**Activate** switches the capture target across windows. Escape closes the list.

## Copy, edit or remove a captured field

Click a name or value to copy it. **Copy pair** copies both as `name: value`.
**Copy all** copies every active pair. A [sidebar notification](manage-notifications.md) confirms the copy.
See [keyboard shortcuts](../reference/shortcuts.md).

Double-click a name or value to edit it, or focus the field and press F2.
Press Enter to save, Escape to cancel or Tab to save and move to the next field.

Right-click a row or choose **Field actions** (⋮), then **Delete pair**.
Choose **Undo** before the notification disappears to restore it.

## Manage a stash

Choose the ellipsis beside **New stash** or beside a stash in the switcher.
Choose **Rename**, enter a name and press Enter. Escape cancels.

![The active stash menu gives access to Rename, Pin and deletion actions](../images/user/menu.png)

**Clear all pairs** leaves the investigation intact. **Delete stash** removes the entire investigation.
Both require confirmation and are permanent. Deleting the active stash creates a fresh empty capture target.
Inspect another stash to reveal its [URL](keep-an-investigation-stash.md) and clear actions.

## Choose a theme

Open the top-right menu → **Preferences → Appearance**. Choose **Light** or **Dark** for a fixed theme.
**System** follows Firefox's website appearance and then the device setting.

## Group stashes by URL

In **Application menu → Preferences → Stash groups**, enter a host or URL pattern and choose **Add group**.
Alternatively, choose **Suggest groups from saved URLs**, check the hosts and select **Create selected groups**.
Each stash appears in the most specific matching group. Removing a group keeps its stashes.

## Choose a query language

In **Preferences → Language pools**, choose **New pool**. Name it, select languages and a default,
then choose **Save pool**. Under **Stash groups**, choose **Edit group**, assign the pool and save.

Return to **Workspace**. Under **Query templates**, choose a language for the active stash or reset it
to the pool default. The [template library](use-query-templates.md) retains templates outside the pool.
