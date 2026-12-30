<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Transfer all settings between Firefox profiles

In the source profile, open **Application menu → Preferences** and scroll to **Transfer all settings**.
Choose **Export settings**. Check that Firefox downloaded `socstash-preferences-v1.json`.

![Transfer all settings offers separate buttons for importing and exporting settings](../images/user/preferences.png)

Keep this file private. It contains literal template text, managed site patterns, URL queries,
aliases, muted hosts, Markdown analysis templates, the bookmark naming preference and usage statistics.
The statistics section identifies groups by UUID and can reveal field, alert and template names.
Group patterns and managed site addresses are still present in other sections.
It excludes stashes, captured pairs, notebook entries, bookmarked URLs, unsaved drafts and browser grants.

## Review a merge

All import previews block the rest of the sidebar while you decide. Scroll through the changes.
Choose **Cancel** or press **Escape** to close the review without importing.

1. Open **Preferences** in the destination profile and use **Import settings** at the bottom.
2. Check the theme, notification corner, layout, groups, pools, resume rules, retention, sites and templates.
   Muted hosts are combined. Statistics follow the separate replacement rule below.
3. Resolve pool name conflicts and decide whether to ignore, rename or replace conflicting templates.
   Check the affected groups, language overrides and sites that already have access.
4. If shorter retention will delete stashes, review the count. To protect a stash, cancel the import,
   [pin the stash](keep-an-investigation-stash.md) and start again.
5. Check the statistics row counts. If the file contains statistics, you must agree to replace the entire history.
   An empty history clears all counts. Older files without this section leave counts unchanged.
6. Acknowledge any immediate expiry only if intended. Choose **Apply settings**.
   If the preview changes, check it again before confirming.

Sites without access stay inactive. Use **Managed sites** to grant access separately.
If the file is rejected, check the reported section and field. A newer format may require an update.

## Transfer just one section

Use **Stash groups**, [Managed sites](transfer-managed-sites.md), [Query templates](use-query-templates.md),
[Analysis templates](write-an-outcome.md) or
[Usage statistics](configure-capture-assistance.md#transfer-usage-statistics).
Each accepts its own file.

In **Stash groups**, choose **Export groups** to save `socstash-groups-v1.json`. It includes
patterns, aliases, default analysis template names and the language pools those groups use.
Transfer [analysis templates](write-an-outcome.md#move-templates-to-another-profile) separately.
Check that each name refers to the intended template in the destination profile.
Layout, retention and resume rules stay local.
Choose **Import groups** in the destination profile. Check the preview for unavailable languages.
**Apply groups** imports the groups without those languages.

![Import review omits the retired language and keeps Kibana Query Language](../images/user/group-review.png)
