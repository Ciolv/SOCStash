<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Configure capture assistance

1. Open **Application menu → Preferences → Stash groups**. Add a URL group for an authorized site.
2. Under **Capture assistance**, choose the group. Automatic capture starts enabled.
3. Enter exact field names, one per line. For example, put `host.name` in **Always highlight**
   and `source.ip` in **Always capture when automatic capture is on**. An exclusion overrides either list.
4. Select **Save**. To stop automatic capture for this group, clear the automatic capture checkbox and save.

Create or activate a stash for the current case. Scroll through visible fields. SOCStash adds new values for
the ten most frequently captured fields in this group and any names you explicitly included.
A notification reports the number added together. Editing or removing a pair prevents automatic recapture
of its old value in this stash. You can still capture that pair manually.

Hold **Ctrl** to see a dashed border around recommended fields. In **Ctrl+Shift+Space**, listen for
**Recommended**. Highlighting a field explicitly does not automatically store it.

## Correct an alert name

Expand **Alert names** in the active stash. Keep one name per line and select **Save**.
A case can have several names. Removing a name prevents automatic detection of that name in this stash.
If the page has no recognized visible rule or alert name, enter one yourself.

## Review or clear counts

![Capture settings for Operations and two manual field counts](../images/user/capture-assistance.png)

Under **Capture assistance**, expand **Usage history**. Filter by group, field, template or alert name.
Each row shows a daily total, including whether field captures were manual or automatic.
Choose **Delete count** for one row or confirm **Reset all counts** to clear every group.
Deleting a stash leaves this three-month local history in place.

Clear **Collect field and query counts** to pause recording. Existing counts still guide recommendations.
Use the separate automatic capture checkbox to stop saving visible fields.
