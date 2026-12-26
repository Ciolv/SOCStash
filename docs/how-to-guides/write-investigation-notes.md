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
2. Type `{{` to see captures beside the caret. Type part of a key to narrow the list.
   You can also choose **Insert a captured value** (+) to browse captures below the editor.
3. Check the number, key and value. Click a suggestion, or press **Up** or **Down** and then **Enter**.
   Press **Escape** to dismiss suggestions and keep the text you typed.
4. Choose **Preview** (eye) beside the heading to check the result. Choose **Edit notes** (pencil)
   to return to the editor. **Copy Markdown** copies the source with the actual values in place
   of references. Check the destination before pasting sensitive evidence.

![Notes suggests source.ip and host.name at the caret after two opening braces](../images/user/note-completion.png)

Choosing `host.name` in the second row inserts `{{host.name#2}}`. The number is its position in the
whole stash, even if it is the first row with that key.

![Notes with capture references, preview and editing controls](../images/user/notebook.png)

Typing a captured value such as `server-03` and then a space creates the reference automatically.
A complete match takes priority over a shorter prefix. For identical values the first matching
row wins. Use the picker to select another row. Use **Undo edit** to keep the literal or
**Redo edit** to restore the reference. The edit history lasts only while Notes stays open.

The preview supports headings, emphasis, lists and code. HTML stays text. Previewing a report
does not fetch linked content. Copied Markdown contains values exactly as captured.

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
