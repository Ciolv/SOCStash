<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Write investigation notes

Select the stash for your investigation. **Notes** opens below **Analysis templates**.
Select the **Notes** heading to collapse or reopen it.
Write Markdown in the editor. Changes save automatically and count as activity for that stash.
Wait for **Saved** before closing Firefox. Pin the stash if you need to keep it beyond the idle period.

## Refer to evidence

1. Place the caret where you want the captured value to appear.
2. Type `{{` to open **Captured values and special placeholders** beside the caret. Numbered captures come
   first. Type part of a field key or placeholder name to narrow the list. Capitalization does not matter.
   Choose **Insert a captured value** (+) to browse just the captures below the editor.
3. Hover over a suggestion or use **Up** and **Down** to highlight it. Press **Enter** to insert it.
   You can also click a suggestion. Press **Escape** to keep the text you typed.
4. Choose **Preview** (eye) beside the heading to check the result. Choose **Edit notes** (pencil)
   to return to the editor. **Copy Markdown** copies the source with the actual values in place
   of references. Check the destination before pasting sensitive evidence.
   If Firefox rejects the copy, select the text under **Select and copy manually** and copy it yourself.
   **Close** dismisses the read-only text and returns focus to **Copy Markdown**. Your notes stay unchanged.

![Two captures above the highlighted stash name placeholder](../images/user/note-completion.png)

Choosing capture 2 for `host.name` inserts `{{host.name#2}}`. The number is its position in the
whole stash, even if it is the first row with that key. A shared capture appears once with its section
labels, including collapsed sections. Independent copies appear separately.

![Notes with capture references, preview and editing controls](../images/user/notebook.png)

Typing a captured value such as `server-03` and then a space creates the reference automatically.
A complete match takes priority over a shorter prefix. For identical values the first matching
row wins. Use the picker to select another row. Use **Undo edit** to keep the literal or
**Redo edit** to restore the reference. The edit history lasts only while Notes stays open.

The preview supports headings, emphasis, lists and code. HTML stays text. Previewing a report
does not fetch linked content. On unusually long lines, the preview may show Markdown symbols
as plain text if formatting takes too long. Copied Markdown contains values exactly as captured.

## Include current stash details

Type `{{stash` and choose `{{stash.name}}` to include the stash name. Rename the stash and preview again
to see the new name. If a captured field also has the key `stash.name`, choose its numbered entry to
use that field's value instead.

Type `{{sub` and choose the **substash.name** entry showing the section you want. Its token
`{{substash.name}}` follows that particular section when renamed or reordered. A new section with the
same name cannot repair a deleted reference. Remove the broken token and pick a replacement, or use
**Undo** after deletion. For all current sections in sidebar order, choose `{{substash.names}}`.

These placeholders work even before you capture a field. Preview and copy use the current details.
Missing URLs, alerts and bookmarks contribute no text.

| Placeholder          | What appears in the output                 |
| -------------------- | ------------------------------------------ |
| `{{stash.name}}`     | Stash name or its default label            |
| `{{stash.url}}`      | URL where you created the stash            |
| `{{alert.name}}`     | Distinct original rules of captured alerts |
| `{{substash.names}}` | Sub-stash names separated by commas        |
| `{{bookmarks}}`      | Markdown links in your chosen order        |
| `{{date}}`           | Local date, such as `2026-03-14`           |
| `{{datetime}}`       | Local date and time with the UTC offset    |

Use `{{notes}}` only in an [analysis template](write-an-outcome.md) to include the notebook.

## Keep references valid

Editing a key or deleting an earlier capture updates its token. Editing the referenced value
changes the preview and copied output. If you delete a referenced row or clear all captures,
SOCStash warns you first. For one field, check the key and row number in the warning. If you
are inspecting another stash, the warning also names that stash. Clearing all captures gives
one warning for all affected references. After deletion, an identical new capture cannot repair the link.
Use the deletion toast’s **Undo** to restore the original row, or remove the broken token and
choose a new capture. Copy stays unavailable while a reference is broken.

A failed save leaves the draft visible. **Retry save** after a temporary failure. If another
sidebar saved newer text, copy your draft manually before reloading and reconcile both versions.
Deleting the stash or letting it expire removes the notebook. Settings exports exclude it.

See [Use analysis templates](write-an-outcome.md) to reuse report structures across investigations.
