<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Organize captured fields in sub-stashes

Use a sub-stash to keep one alert's fields together while investigating several alerts in one stash.
For example, two failed logins can have different IP addresses but the same user.
The same field number under two headings means both show one shared pair.

![Two failed logins with separate hosts and addresses and a shared user](../images/user/sub-stashes.png)

## Group related evidence

1. [Capture a field](use-stash-workspace.md#capture-a-kibana-field) from a verified alert in the active investigation.
   With [grouping enabled](configure-capture-assistance.md), the first capture creates an alert section.
   Another alert with the same rule gets its own section when its identity is clear.
2. [Check the capture sources](#compare-capture-sources) and section memberships.
   A Discover result or a selection across multiple alerts stays at **Case level** or **Ungrouped**.
   With no visible sections the fields stay in a single list.
3. To organize a field yourself, choose **Move to…** in the sidebar notification or field menu.
   Select an existing section or **New sub-stash…**, enter a name and choose **Create and move**.

Press **Shift+F10** on a field to open its menu. Alternatively, drag its handle anywhere inside
the destination section, including onto an existing row. Existing fields keep their order and values.
If the section is collapsed, drop on its heading to move the field and expand the section.
Drop on **Move to parent** to remove a section association.
Press **Escape** or release outside a target to cancel. Moving keeps the original source and Notes references.
Use **Undo** promptly, before another evidence change.

## Name a sub-stash

Choose **+ Sub-stash** beside **Captured fields**, enter a name and press **Enter** or choose **Create**.
Choose **Cancel** to leave your fields as they are. The top **+ New stash** starts a separate investigation.

![New sub-stash with the name VPN baseline and separate Cancel and Create buttons](../images/user/new-sub-stash.png)

## Compare capture sources

Choose **Field actions → Field details**. **In sections** shows where the field appears now.
The **Shared** label means that editing the value affects all listed sections.

![Shared event.dataset with two section names and separate capture records](../images/user/field-details.png)

Under **Capture sources**, compare the alert IDs when the alert names match.
Each record shows when and how you captured the field. Expand **Source URL** to select the full address
without opening the page. Press **Escape** or choose **Close** to return to the stash.

## Correct one alert without changing another

- **Link to…** adds an existing section to the field. Edits to a **Shared** field apply everywhere.
- To correct just one alert, choose **Unlink** on its row, edit the independent copy and press **Enter**.
  **Escape** cancels the edit and keeps the separate copy. Existing Notes references still use the original.
- To combine identical copies, choose **Link identical fields** and select the field to keep.
  Its links and the other copy's links now point to the same field.
- **Remove from sub-stash** drops only the current link. Removing the last one returns the field
  to parent level. **Delete everywhere** removes the field itself.

## Review and copy

Select a heading to collapse or expand it. Drag the section handle or choose **Move up** or **Move down**
in its menu. Use **Rename sub-stash** to add context. **Restore automatic name** returns to the alert label.
When available, **View source alert** opens the linked alert. The order and collapsed state persist.

Open the three-dot menu beside a section heading to act on that section.
Use the menu beside **Captured fields** for actions across the whole stash.

![The first alert's menu offers rename, copy, move down and delete actions](../images/user/sub-stash-actions.png)

- **Copy fields in sub-stash** copies one section.
- **Copy all** copies each field once in capture order, including independent copies.
- **Captured fields actions → Copy grouped** repeats shared fields under each relevant heading.

Collapsed fields remain available in [query templates](use-query-templates.md) and
[Notes](write-investigation-notes.md). Use the labels in the chooser to distinguish similar values.

## Work with fields outside sub-stashes

When you have sub-stashes, **Case level** lists fields that belong to none of them.
Outside a Kibana case this section is called **Ungrouped**. It stays at the bottom.
Select its heading to collapse or expand it. **Collapse all** and **Expand all** include it too.

![Case level and its actions below a Test Alert sub-stash](../images/user/case-level.png)

Open the three-dot menu beside **Case level** or **Ungrouped**, even when collapsed.
Choose **Copy fields** to copy just these fields in capture order.
Choose **Delete fields** to review the count and any Notes warning before confirming.
Fields in sub-stashes stay intact. The empty heading disappears. Choose **Undo** to restore the deleted fields.

## Delete a section or clear the investigation

Choose **Delete sub-stash** in the section menu. For a populated section, review the counts.
The dialog opens with **Cancel** focused. Press **Escape** to leave the section unchanged.

![Delete sub-stash with four exclusive fields and two shared fields](../images/user/delete-sub-stash.png)

Choose **Move fields to parent** to keep exclusive fields at parent level.
Choose the red **Delete fields** button to remove them along with the sub-stash.
Either way, shared fields remain in their other sections. Check any Notes warning before confirming.
Use **Undo** to reverse the deletion. **Captured fields actions → Restore deleted alert…** enables grouping
again for a deleted alert. It cannot recover destroyed values.

To clear all fields, choose **Clear all pairs** in the stash menu. If the stash contains sections, choose
whether to keep them or remove them too. Empty manual sections remain visible when kept.
Empty automatic sections hide until they have fields again.
