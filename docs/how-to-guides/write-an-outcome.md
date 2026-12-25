<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Write an investigation outcome

## Keep useful links

1. Expand **Bookmarks** in the active stash. Choose **Current tab** to use the page Firefox can read.
   Use **Enter URL** to paste an HTTP or HTTPS address from any site, including one outside managed sites.
2. Keep the suggested name, change it or leave it empty. Choose **Save bookmark**.
   Clear **Ask for a name when bookmarking** to skip this step for future current-tab bookmarks.
3. Use **Rename** to give a saved URL a label or clear it. Use the arrows to arrange the links.
   Select a bookmark to open a new tab. Neither saving nor opening a link enables capture.

![Two named bookmarks with controls to rename or reorder them](../images/user/bookmarks.png)

## Assemble a report

1. Expand **Outcome templates** and choose **New outcome**.
2. Name the template and write Markdown. For example, try this with a stash that contains
   `user.name` and `timestamp`.

   ```markdown
   ## {{user.name}} · {{timestamp#1}}
   {{notes}}

   ### References
   {{bookmarks}}
   ```

3. Keep **All groups** for general use or clear it and select the URL groups that should offer this report.
   Choose **Save template**.
4. Use **Copy** to place the finished report on the clipboard, or **Insert into notes** to continue editing.
   If your notes already contain text, choose **Append**, **Overwrite** or **Cancel**.
   A template containing `{{notes}}` already includes the current notes. Choose overwrite to avoid duplicating them.

![Outcome templates with direct copy and insertion into notes](../images/user/outcomes.png)

In a template, `{{timestamp#1}}` picks the first timestamp in display order.
When inserted, it may become `{{timestamp#2}}` if that timestamp occupies the second row in the stash.
This keeps the note attached to the same field. A bare key such as `{{user.name}}` must identify a single value.

Use `{{stash.name}}`, `{{stash.url}}`, `{{alert.name}}`, `{{date}}` and `{{datetime}}` for current details.
The date and time use your local clock. Review the copied text before sharing sensitive incident data.

## Move templates to another profile

Open **Application menu → Manage outcomes**. Use **Export templates** next to one source,
or select several and choose
**Export selected**. The top export action saves the whole library if nothing is selected.
Use **Import templates** in the destination and resolve each name conflict before **Confirm import**.
Restrictions stay in place even if the destination currently has no matching URL group.

The file contains the exact Markdown you wrote. Recheck it for sensitive text before sharing.
To include URL groups and the bookmark naming preference, [transfer all settings](transfer-preferences.md).
