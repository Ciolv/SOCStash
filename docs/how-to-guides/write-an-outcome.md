<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Use analysis templates and bookmark evidence

## Keep useful links

1. Expand **Bookmarks** in the active stash. Choose **Current tab** to use the page Firefox can read.
   Use **Enter URL** to paste an HTTP or HTTPS address from any site, including one outside managed sites.
2. Keep the suggested name, change it or leave it empty. Choose **Save bookmark** or press **Enter**.
3. Use **Rename** to give a saved URL a label or clear it. Use the arrows to arrange the links.
   Select a bookmark to open a new tab. Neither saving nor opening a link enables capture.
4. To remove a link, choose its trash button, check the bookmark and confirm. Press **Escape** to keep it.

![Two named bookmarks with controls to rename or reorder them](../images/user/bookmarks.png)

To save new links without a name, open **Preferences** and choose **Bookmarks** under **Investigations**.
Clear **Ask for a name when bookmarking**. The change applies to all stashes. **Current tab** now saves
the link immediately. New links display their URL until you rename them. Existing names stay in place.

## Create an analysis template

1. Open **Application menu → Manage analysis templates** and choose **New template**.
   With the menu button focused, press **Enter**, then **Down** to reach **Manage analysis templates**.
   Press **Enter** to open it or **Escape** to close the menu. You can also find **Analysis templates** in Preferences.

   ![Application menu with separate query and analysis template actions](../images/user/application-menu.png)

2. Name the template and write Markdown. For example, try this with a stash that contains
   `user.name` and `timestamp`.

   ```markdown
   ## {{user.name}} · {{timestamp#1}}
   {{notes}}

   ### References
   {{bookmarks}}
   ```

3. Open **Special placeholders** to see how to include notes, stash details, alerts, bookmarks or the current time.
4. Under **Available to**, keep **All groups** or choose **Selected URL groups**.
   Use **Add URL group** for each group that should offer this template. Choose **Save template**.

![Markdown editor with separate placeholder help and Operations selected](../images/user/analysis-editor.png)

## Copy a report or insert it into notes

1. Return to the workspace. Under **Analysis templates**, search for a word in the template name.
   Search ignores case and shows up to ten results, with exact matches first, then names that start with
   your search text, then other matches. Clear the search to see up to three names in alphabetical order.
   The list only offers templates available to the active stash.
2. Select the template name to copy the finished Markdown report. Choose **Insert to notes** to edit it instead.
3. If a highlighted field has several matches, choose one value for each occurrence. Check its sub-stash
   label to identify the right alert. Choose **Copy** or **Insert to notes** to continue.
   Press **Escape** or select **Cancel** to leave the clipboard and Notes unchanged.
4. If Notes contains text, a dialog offers **Append**, **Overwrite** or **Cancel**.
   **Overwrite** replaces your existing Notes. Press **Escape** to keep them unchanged.
   A template containing `{{notes}}` already includes the current notes. Choose overwrite to avoid duplicating them.

![Analysis template search with copy and Insert to notes actions](../images/user/outcomes.png)

For example, when two alerts have different versions, a template containing `{{_version}}` lets you choose
which alert to report. The newest capture appears first. Collapsed sections still participate.

![Analysis template with the version from the db-02 alert selected](../images/user/analysis-choice.png)

In a template, `{{timestamp#1}}` always picks the first timestamp in display order without asking.
When inserted, it may become `{{timestamp#2}}` if that timestamp occupies the second row in the stash.
This keeps the note attached to the same field. If no capture matches a key, check its spelling or index.

Use `{{substash.names}}` to list section names in sidebar order. To refer to one section, choose
its `{{substash.name}}` entry in Notes and include `{{notes}}` in your template. The report follows
the original section through renames and reordering. `{{alert.name}}` lists original rule names from
captured alerts.

The [special placeholders](write-investigation-notes.md#include-current-stash-details) for stash details,
bookmarks and local time also work directly in Notes. Type `{{` in Notes to choose one. Only analysis templates
can include the notebook itself through `{{notes}}`. Review the copied text before sharing sensitive incident data.

## Move templates to another profile

Open **Application menu → Manage analysis templates**. Select one or more templates or choose
**Select all templates** to include the whole library. Choose **Export templates**.
Use **Import templates** in the destination and resolve each name conflict before **Confirm import**.
Restrictions stay in place even if the destination currently has no matching URL group.

The file contains the exact Markdown you wrote. Recheck it for sensitive text before sharing.
To include URL groups and the bookmark naming preference, [transfer all settings](transfer-preferences.md).
