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

## Capture a Kibana field

1. [Enable capture](../tutorials/first-investigation.md#enable-capture) on your Kibana site.
2. In Discover, Alerts, Timeline or a Security case, bring the field name and value into view together.
   In a case, open **Attachments** and expand the alerts table. To see the individual fields of an alert,
   open its details from **Attachments** or **Activity**.
   For a result grid, keep the column header visible. In a details panel, use the table view.
   In a **Summary** cell, choose one of the individual fields inside the cell.
3. Hold **Ctrl** and click the outlined **value** in the row you want. A shared column heading
   cannot tell SOCStash which row to save. If hovering reveals row actions, keep the pointer
   on the value to capture it.
4. Check the notification for the field, its value and the destination stash.

With the keyboard, press **Ctrl+Shift+Space** to [list detected fields](../reference/shortcuts.md#on-an-enabled-page).
Use **Tab** to find the value and **Enter** to save it. If the results refresh, reopen the list.

On a crowded grid, scroll the field into view and hold **Ctrl** again to refresh the highlights.
SOCStash skips empty labels, names longer than 128 characters and names with tabs, line breaks
or other whitespace besides ordinary spaces. If a field has no outline,
[select the text and name it yourself](../tutorials/first-investigation.md#save-a-field).
The captured key follows the visible label, so check the spelling before using a query template.

Where Kibana shows a type icon for a field in a detail row or grid column, SOCStash keeps the
declaration with that field. Manual selection can use the icon when you select one complete value.
The Alerts grid can lack type icons. Open an alert's **Table** tab to capture the field with its
type. If a Discover or Timeline column lacks a type icon, try expanding a result to see its details.
**Summary** lists may have no field types. When no clear declaration is available,
[templates](use-query-templates.md#check-how-values-will-appear) quote the value.
Copying a value directly from the sidebar always keeps its text unchanged.

To compare several alerts, [organize fields in sub-stashes](organize-captured-fields.md).
You can correct a shared field for one alert and copy evidence under section headings.

## Reuse a field name

Select text on an enabled page and press **Ctrl+Shift+X**. Start typing in **Field name**.
If the page and active stash belong to the same configured URL group, up to ten matching field names
from saved stashes in that group appear. Suggestions contain only names, even with collection paused.

- Click a name or highlight it with **↑** or **↓** and press **Enter** to insert it.
  Check the name, then press **Enter** again to save.
- To use your own spelling, press **Escape** to close the list and continue typing.
  **Enter** saves your text when no name is highlighted. **Escape** with the list closed cancels capture.

![Field name suggestions with source.port highlighted](../images/user/field-suggestions.png)

## Copy, edit or remove a captured field

Click a name or value to copy it. **Copy pair** copies both as `name: value`.
**Copy all** copies every active pair. A [sidebar notification](manage-notifications.md) confirms the copy.
See [keyboard shortcuts](../reference/shortcuts.md).

Double-click a name or value to edit it, or focus the field and press F2.
The editor stays in the field's column. Use the check mark to save or the × to cancel.

![Editing a captured name beside its value with Save and Cancel](../images/user/inline-field-editing.png)

Press Enter to save, Escape to cancel or Tab to save and move to the next field.
If saving would duplicate an existing pair, focus moves to **Discard change**.
Choose it or press Escape to keep both original pairs. Tab reaches **Delete this pair**,
which permanently removes the pair being edited. This action has no Undo.

Right-click a row or choose **Field actions** (⋮), then **Delete pair**.
For a shared field choose **Delete everywhere** to remove it from every sub-stash.
Choose **Undo** before the notification disappears to restore it.

## Manage a stash

Choose the ellipsis beside **New stash** or beside a stash in the switcher.
Choose **Rename**, enter a name and press Enter. Escape cancels.

Every stash keeps a number even when you give it a name. A new stash takes the next number above
the highest remaining one, skipping labels already used as names. For example, if you delete Stash 1
and keep Stashes 2 and 3, the next is Stash 4. If only Stash 1 remains, the next is Stash 2.
When every stash expires or you delete the last one, the empty replacement starts at Stash 1.

![The active stash menu gives access to Rename, Pin and deletion actions](../images/user/menu.png)

**Clear all pairs** leaves the investigation intact. **Delete stash** removes the entire investigation.
Both open a dialog that blocks the rest of the sidebar. Check the stash name, field count and any Notes warning.
Press **Escape** or choose **Cancel** to return without making changes.
When clearing a stash with sections, choose whether to keep the sections.
Only grouped clearing offers **Undo**. Deleting a stash is permanent. Deleting the active stash creates
a fresh empty capture target.

![Clear all pairs asks for confirmation with Cancel focused](../images/user/clear-pairs.png)

Inspect another stash to reveal its [URL](keep-an-investigation-stash.md) and clear actions.

## Choose a theme

Open the top-right menu → **Preferences → Appearance**. Choose **Light** or **Dark** for a fixed theme.
**System** follows Firefox's website appearance and then the device setting.

## Group stashes by URL

In **Application menu → Preferences → Stash groups**, choose **Add group** and enter a host or URL pattern.
To change a saved group, choose **Edit group**. Choose **Save group** to apply your changes or **Cancel** to
return to the list without saving.

![Stash groups with Add group above the saved Operations group](../images/user/stash-groups.png)

To create several groups at once, choose **Add group** and leave the manual fields blank.
Choose **Suggest groups from saved URLs** below the form. Check the hosts, review their stash counts
and select **Create selected groups**. **Cancel** clears the preview without creating groups.

![Saved hosts with stash counts and a button to create selected groups](../images/user/group-suggestions.png)

Each stash appears in the most specific matching group. Removing a group keeps its stashes.
To prefill Notes for new investigations, choose a
[default analysis template](write-an-outcome.md#start-notes-with-a-group-template) when adding or editing a group.

## Choose a query language

In **Preferences → Language pools**, choose **New pool**. Name it, select languages and a default,
then choose **Save pool**. Under **Stash groups**, choose **Edit group**, assign the pool and save.

Return to **Workspace**. Under **Query templates**, choose a language for the active stash or reset it
to the pool default. The [template library](use-query-templates.md) retains templates outside the pool.
