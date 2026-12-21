<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Use query templates in the sidebar

## Save a query

1. Open **Template settings** under **Query templates**. Choose **New template**.
2. Enter a unique name and select the language of your target query.
3. Insert a placeholder where a whole string literal belongs. For example, enter
   `host.name: {{host}} AND event.id: {{event.id}}` for a Kibana query.
   The formatter adds the quotes. Leave quotes out of the surrounding query.
4. Save the template. The library stores source locally across browser restarts.

Keys match exactly, including whitespace and case. To reference a key containing braces, use a
JSON string inside the placeholder, such as `{{"a}b"}}`. Type `\{{` to emit literal opening braces.

## Copy a query

Choose the template name in the sidebar. The active stash supplies values even while you inspect another stash.
A group with a language pool limits the visible templates to the languages in that pool.
The full library remains available under **Template settings**.

When the same key has several captures, select a value for each highlighted occurrence and choose **Copy**.
Press **Esc** to cancel. A missing key contributes no text. Check the notice for missing keys and
review the pasted text before running a query. SOCStash never submits it.

## Move or remove templates

Select entries and choose **Export selected**, or choose **Export all**. The JSON file contains source
text, including any secrets typed directly into it. Check the file before sharing it.

Choose **Import templates** to review additions, duplicates and conflicts. Choose **Rename**,
**Replace** or **Ignore** for each conflict and confirm the review. The file must contain only
supported language identifiers.

For an unavailable language, you can reassign templates individually. To remove them together,
review their names and choose **Export and then delete**. Allow Firefox download access so
SOCStash can verify that the save completed. Cancelling leaves the templates in the library.
