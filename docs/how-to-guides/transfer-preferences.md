<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Transfer all settings between Firefox profiles

In the source profile, open the application menu, choose **Preferences** and scroll to
**Transfer all settings**. Choose **Export settings**. Firefox handles the download of
`socstash-preferences-v1.json`. Check the download before closing the original profile.

Keep this file private. It contains literal template text, managed site patterns, URL queries,
aliases and muted hosts. It excludes stashes, captured pairs, unsaved drafts and browser grants.

## Review a merge

1. Open **Preferences** in the destination profile and use **Import settings** at the bottom.
2. Check the theme, layout, groups, pools, resume rules, retention, sites and template changes.
   Muted hosts are combined. Entries that appear only in the destination are kept.
3. Resolve pool name conflicts and decide whether to ignore, rename or replace conflicting templates.
   Check the affected groups, language overrides and sites that already have access.
4. If shorter retention will delete stashes, review the count. To protect a stash, cancel the import,
   [pin the stash](keep-an-investigation-stash.md) and start again.
5. Choose **Apply settings**. If the preview changes, check it again before confirming.

Sites without access stay inactive. Use **Managed sites** to grant access separately.
If the file is rejected, check the reported section and field. A newer format may require an update.

## Transfer just one section

Use the controls inside **Groups**, **Managed sites** or **Templates** to move only that section.
Each accepts its own document. The complete file embeds those documents as `settings`, `sites`
and `templates`. The `appearance` section holds the theme.
