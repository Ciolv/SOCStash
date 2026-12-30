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

3. Type `{{` to see field names from retained stashes and local capture statistics in the active URL group.
   An ungrouped stash suggests only its own fields. Special placeholders are available even before capture.
   Use **Up** or **Down** and **Enter**, or click a match. **Escape** dismisses the list. **Ctrl+Z** undoes
   an insertion. Open **Special placeholders** for a full list of descriptions.

   ![Markdown source with field and live placeholder suggestions](../images/user/analysis-completion.png)

4. Under **Available to**, keep **All groups** or choose **Selected URL groups**.
   Use **Add URL group** for each group that should offer this template. Choose **Save template**.

![Markdown editor with separate placeholder help and Operations selected](../images/user/analysis-editor.png)

## Start Notes with a group template

1. Save a template that works before you capture any evidence. For example, name it **Incident review** and enter

   ```markdown
   # Triage {{date}}

   ## Findings
   ```

2. Open **Application menu → Preferences → Stash groups**. Choose **Edit group**, or choose **Add group**
   and enter a host or URL pattern.
3. Under **Default analysis template**, choose **Incident review**. Select **Save group**.
   To stop prefilling Notes, choose **None** and save.

![Operations group with Incident review selected as its default analysis template](../images/user/group-default.png)

The list includes templates available to the group that need no captured fields. You can use
`{{stash.name}}`, `{{notes}}`, dates and other special placeholders. Keep templates that need
fields such as `{{user.name}}` for manual insertion. If a saved choice becomes unavailable after a rename,
deletion or edit, select another template or clear it. An eligible template with the same name can be used again.

Create a stash with a matching URL to start with the template in Notes. The most specific group wins.
Setting a URL that moves a stash into the group also fills empty Notes. If you have already written findings,
choose **Append** to add the template after a blank line, **Overwrite** to replace the findings or **Cancel**
to keep them. All three choices keep the URL. Editing a URL within the same group, reopening a stash or
changing the group setting leaves existing Notes alone.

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
bookmarks and local time also work directly in Notes. Type `{{` in Notes to choose one. Analysis and query templates
can include the notebook itself through `{{notes}}`. Review copied text before sharing sensitive incident data.

## Move templates to another profile

Open **Application menu → Manage analysis templates**. Select one or more templates or choose
**Select all templates** to include the whole library. Choose **Export templates**.
Use **Import templates** in the destination and resolve each name conflict before **Confirm import**.
Restrictions stay in place even if the destination currently has no matching URL group.

The file contains the exact Markdown you wrote. Recheck it for sensitive text before sharing.
To include URL groups and the bookmark naming preference, [transfer all settings](transfer-preferences.md).
