<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Use query templates in the sidebar

## Save a query

Use the [two sample fields](../tutorials/first-investigation.md) or adapt the names to your stash.

1. Open **Application menu → Manage templates → New template**.
2. Name it `Host and IP` and choose **Kibana Query Language**.
3. Enter `host.name: {{host.name}} AND source.ip: {{source.ip}}` in **Query source**.
   The formatter adds the quotes around each value.
4. Choose **Save template**. Firefox keeps the template in this profile.

![The Host and IP template uses placeholders for host.name and source.ip](../images/user/template-editor.png)

Keys match exactly, including whitespace and case. To reference a key containing braces, use a
JSON string inside the placeholder, such as `{{"a}b"}}`. Type `\{{` to emit literal opening braces.

## Choose the template language

Match the language to the destination editor. For a stash containing `host.name` with the value
`web-01`, use one of these examples.

- For Kibana Query Language or Lucene, `host.name: {{host.name}}` copies `host.name: "web-01"`.
- For ES|QL, `FROM logs-* | WHERE host.name == {{host.name}}` copies
  `FROM logs-* | WHERE host.name == "web-01"`. Replace `logs-*` with your index pattern.

### Check how values will appear

SOCStash stores the displayed text. A template uses the declaration of the value you choose
for each placeholder. Leave the placeholder unquoted in the template.

| Declared type | Displayed value | KQL and ES\|QL | Lucene    |
| ------------- | --------------- | -------------- | --------- |
| Number        | `42`            | `42`           | `42`      |
| Number        | `-1.25`         | `-1.25`        | `\-1.25`  |
| Boolean       | `false`         | `false`        | `false`   |
| String        | `42`            | `"42"`         | `"42"`    |
| Unknown       | `true`          | `"true"`       | `"true"`  |
| Number        | `007`           | `"007"`        | `"007"`   |

Only decimal numbers with plain digits and lowercase Booleans can appear unquoted.
A formatted number such as `16,750` remains quoted. IP addresses and dates stay quoted too.
A localized date may lack the time zone or format your index needs. Check the copied query
before running it. SOCStash does not translate display dates or supply a time zone.

KQL and ES|QL escape tabs and line breaks. Lucene rejects those values. If copying fails,
review the field and the selected language before pasting. Your clipboard may still hold older text.

## Copy a query

Return to **Workspace** and choose **Host and IP** under **Query templates**. Paste into a private editor.
With the sample fields, expect `host.name: "web-01" AND source.ip: "192.0.2.42"`.

![The Host and IP shortcut appears above the two fields used to fill the query](../images/user/templates.png)

Search by name for up to ten matches. Clear the search for the three most used in this sidebar session.
If a [language pool](use-stash-workspace.md#choose-a-query-language) hides a template,
**Manage templates** still shows the full library.

When the same key has several captures, select a value for each highlighted occurrence and choose **Copy**.
Press **Esc** to cancel. A missing key contributes no text. Check the notice for missing keys and
review the pasted text before running a query. SOCStash never submits it.

## Move or remove templates

Check one or more templates to enable **Export templates**. The count includes checked entries hidden by search.
Use **Select all templates** to check or clear the entire library.

![One of three templates selected for export](../images/user/template-selection.png)

Choose **Export templates** to download only the checked entries. The JSON file contains source text,
including any secrets typed directly into it. Check the file before sharing it.

Choose **Import templates** to review additions, duplicates and conflicts. Choose **Rename**,
**Replace** or **Ignore** for each conflict and confirm the review. The file must contain only
supported language identifiers.

For an unavailable language, you can reassign templates individually. To remove them together,
review their names and choose **Export and then delete**. Allow Firefox download access so
SOCStash can verify that the save completed. Cancelling leaves the templates in the library.
