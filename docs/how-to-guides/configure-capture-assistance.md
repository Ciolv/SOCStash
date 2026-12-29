<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Configure capture assistance

1. Open **Application menu → Preferences → Stash groups**. Add a URL group for an authorized site.
2. Return to **Preferences** and choose **Capture assistance**. Select the URL group.
   Automatic capture starts enabled.
3. Enter an exact field name under a rule. Choose **Add** or press **Enter**.
   For example, add `host.name` under **Always highlight** and `source.ip` under
   **Always capture when automatic capture is on**. An exclusion overrides either list.
4. To remove an item, choose its trash button. Select **Save** before switching groups.
   To stop automatic capture for this group, clear the automatic capture checkbox and save.

Create or activate a stash for the current case. Scroll through visible fields. SOCStash adds new values for
the ten most frequently captured fields in this group and any names you explicitly included.
A notification reports the number added together. Editing or removing a pair prevents automatic recapture
of its old value in this stash. You can still capture that pair manually.

In a Kibana Security case, open an individual alert from **Attachments** or **Activity**.
Automatic capture considers visible fields in that alert's detail table only. Close the detail to stop it.
Use **Ctrl+click** or **Ctrl+Shift+Space** to capture an Alerts grid cell yourself.

Hold **Ctrl** to see a dashed border around recommended fields. In **Ctrl+Shift+Space**, listen for
**Recommended**. Highlighting a field explicitly does not automatically store it.

## Choose which captures to group

Select the URL group in **Capture assistance**. Two settings start enabled.

- **Group automatic captures by alert** puts eligible automatic captures into the matching alert sub-stash.
- **Group manual captures by alert** does the same for fields you click or select in a verified alert.

Clear either checkbox and select **Save** to keep new captures of that kind at parent level.
Existing sections and links stay in place. These controls do not turn automatic capture on.

On an authorized site outside any configured URL group, automatic capture stays off. Manual captures
still group by default when SOCStash can verify the alert in your active investigation. To change
that default for a site, add a matching URL group and adjust its manual grouping setting.

For example, open an alert's **Table** tab in a case and capture `host.name`. When SOCStash can verify
the alert ID, the first capture creates a sub-stash. Capture another field there to reuse the same section.
A different alert from the same rule gets its own section. Renaming a section keeps the original rule
name for usage counts and `{{alert.name}}` in Notes.

You do not need to configure `_id` to group alerts. SOCStash uses it as metadata without adding a field
or usage count. For example, two alerts that share `event.dataset: sample_web_logs` show the same numbered
field in both sections with one capture count. To include `_id` in your evidence too, capture it manually
or add it to the automatic field list. The normal counting rules apply to that field.

A grid row without an alert ID, a selection across multiple alerts, a case comment or a Discover result
stays at parent level. An open alert beside the selection is not enough to establish a match.
Use **Move** in the field menu to organize that evidence yourself.

## Review or clear counts

![Capture settings for Operations and two manual field counts](../images/user/capture-assistance.png)

Under **Capture assistance**, expand **Usage history**. Filter by group, field, template or alert name.
Each row shows a daily total, including whether field captures were manual or automatic.
Choose **Delete count** and confirm to remove one row. To clear every group, including hidden rows,
choose **Reset all counts**.
Focus moves to **Cancel**. Press Escape to return without deleting anything, or choose **Reset all counts**
again to confirm. After a reset, focus returns to the history filter.
Deleting a stash leaves this three-month local history in place.

![Cancel has focus before resetting counts for every group](../images/user/history-reset.png)

Clear **Collect field and query counts** to pause recording. Existing counts still guide recommendations.
Use the separate automatic capture checkbox to stop saving visible fields.

## Transfer usage statistics

1. Under **Capture assistance**, expand **Usage history** and choose **Export statistics**.
   Keep `socstash-statistics-v1.json` private. It uses group UUIDs and can include field, alert and template names.
   It leaves out site patterns, captured values, query bodies and capture settings.
2. On the destination profile, consider exporting the current statistics as a backup first.
   Choose **Import statistics** and select the file.
3. Compare the saved and incoming daily row counts. Only rows in the three-month retention period are kept.
   If no rows remain, applying the file clears the entire history.
4. Check **Replace statistics for every group** and choose **Apply statistics**.
   **Cancel** leaves the history unchanged. Collection and automatic capture choices stay as they were.

![Review replacing two saved daily rows with one imported row](../images/user/statistics.png)

Statistics collection starts enabled for configured groups. A statistics file cannot create groups or
grant site access. Unmatched groups appear as UUIDs. To move group definitions and query templates as well,
[transfer all settings](transfer-preferences.md).
