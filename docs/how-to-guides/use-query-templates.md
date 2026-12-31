<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Use query templates in the sidebar

## Save a query

Use the [two sample fields](../tutorials/first-investigation.md) or adapt the names to your stash.

1. Open **Application menu → Manage query templates → New template**.
2. Name it `Host and IP` and choose **Kibana Query Language**.
3. Enter `host.name: {{host.name}} AND source.ip: {{source.ip}}` in **Query source**.
   Leave the placeholders unquoted so each formatter can render a complete value.
4. Choose **Save template**. Firefox keeps the template in this profile.

Keys match exactly, including whitespace and case. To reference a key containing braces, use a
JSON string inside the placeholder, such as `{{"a}b"}}`. Type `\{{` to emit literal opening braces.

## Insert a field comparison

Type `sou` in **Query source** to find fields such as `source.ip` from the active URL group's stashes
and local capture statistics. A field name can still appear after its original stash expires.
For an ungrouped stash, suggestions come only from that stash. You can also type a field name in full.

Matches appear beside the caret, above the line if space below is limited.
Hover over a field or use **Up** and **Down** to highlight it. Press **Enter** to insert it, or click the field.
Press **Escape** to keep typing without inserting a suggestion. Use **Ctrl+Z** to undo an insertion.

![The query editor suggests source.ip beside the typed prefix sou](../images/user/query-completion.png)

Choosing `source.ip` inserts `source.ip : {{source.ip}}` for KQL or Lucene, or
`source.ip == {{source.ip}}` for ES|QL. If you have already typed `host: sou`, selecting the same field
completes just the placeholder, giving `host: {{source.ip}}`. Copy still uses only the active stash's values.

## Insert a placeholder

Type `{{` where a value belongs. Choose a field name or a special placeholder, even in an empty stash.
For example, `case: {{stash.name}}` uses the current stash name when you copy the query.
The [analysis template placeholders](../reference/requirements.md#wf-02-analysis-templates)
also work here. Review any template that includes `{{notes}}` before copying sensitive information.

![Query source showing a known field and descriptions of live placeholders](../images/user/query-placeholders.png)

To use a captured field with a special name, choose the field row. For example, `{{"date"}}` uses
the captured value while `{{date}}` uses today's date.

## Choose the template language

To keep several versions under one name, edit the template and switch **Query language**.
Enter a query for each language you use. Switch back to review earlier drafts. Choose
**Remove version** to discard one source, then **Save template** to keep the others.

![Host and IP has three versions with ES|QL selected for editing](../images/user/template-editor.png)

For example, to search for the same host in different languages, use the following sources.
Here the stash contains `host.name` with the value `web-01`.

- For Kibana Query Language or Lucene, `host.name: {{host.name}}` copies `host.name: "web-01"`.
- For ES|QL, `FROM logs-* | WHERE host.name == {{host.name}}` copies
  `FROM logs-* | WHERE host.name == "web-01"`. Replace `logs-*` with your index pattern.

### Review a syntax warning

The editor highlights query terms and placeholders. Saving checks each version locally,
without running a search or reading the stash. A warning identifies the language, line and column.
For example, an ES|QL pipeline ending with `|` needs another command. Correct it and save again.

![The editor identifies an ES|QL syntax warning and offers Save anyway](../images/user/template-warning.png)

The check covers common syntax mistakes. It can miss mistakes or flag syntax your server accepts.
It cannot verify index names, field mappings or values supplied later. If you have checked the
source, choose **Save anyway** to keep the draft as written. Editing it resets that choice.
You still need a unique name, a supported language and a nonblank source of at most 64 KiB
per version. Fix malformed placeholders before saving.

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

Return to **Workspace** and choose **Host and IP** under **Query templates**.
Choose **Copy in Kibana Query Language** if prompted and paste into a private editor.
With the sample fields and the original KQL version, expect `host.name: "web-01" AND source.ip: "192.0.2.42"`.

![The Host and IP shortcut appears above the two fields used to fill the query](../images/user/templates.png)

Search by name for up to ten matches. Search ignores case and lists exact matches first, then names that
start with your search text, then other matches. Clear the search for up to three suggestions.
In a URL group, templates with all required fields available come first. Repeating a field counts once.
SOCStash checks the preferred language version when present. Otherwise it uses the best eligible version.
Ties favor the preferred language, then [local copy counts](configure-capture-assistance.md#review-or-clear-counts),
the fraction of fields available and finally the template name.
Outside a group the list uses successful copies in this sidebar session.
If a [language pool](use-stash-workspace.md#choose-a-query-language) hides a template,
**Manage query templates** still shows the full library.

Each template appears once. SOCStash uses the version matching the active stash language.
With no language set, it uses the only eligible version if there is just one. Otherwise, or
if the stash language has no matching version, choose **Copy in** for the language you need.
This choice applies to one copy. Changing the stash language cancels any open picker.

![Choose a language for one copy of a template](../images/user/template-language.png)

When the same key has several captures, select a value for each highlighted occurrence and choose **Copy**.
The newest capture appears first. Look for [sub-stash labels](organize-captured-fields.md) to match the
right host and address. Collapsed sections still participate. A shared pair appears once with all its labels.
Use the number beside each grouped value to match it to **Captured fields**. Independent copies
keep their own numbers, even when both the text and the section match.
Press **Esc** to cancel. A missing key contributes no text. Check the notice for missing keys and
review the pasted text before running a query. SOCStash never submits it.

## Move or remove templates

Check one or more templates to enable **Export templates**. The count includes checked entries hidden by search.
Use **Select all templates** to check or clear the entire library.

![One of three templates selected for export](../images/user/template-selection.png)

Choose **Export templates** to download only the checked entries. The JSON file contains source text,
including every saved language version and any secrets typed directly into it. Check the file before sharing it.

Choose **Import templates** to review additions, duplicates and conflicts. Choose **Rename**,
**Replace** or **Ignore** for each conflict and confirm the review. The file must contain only
supported language identifiers. **Replace** overwrites every version under that name.
Use **Rename** to keep the original versions together under their existing name.

To remove an unavailable language from several templates,
review their names and choose **Export and then delete**. Allow Firefox download access so
SOCStash can verify that the save completed. Cancelling leaves the templates in the library.
Other languages remain available. A template disappears only when its last version is removed.
