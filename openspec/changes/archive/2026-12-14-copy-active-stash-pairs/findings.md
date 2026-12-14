<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox bulk clipboard verification

Temporarily installed an unsigned SOCStash development package in a fresh Firefox 153.8.0 ESR profile on
an isolated Xvfb display. The harness seeded two synthetic captures with the same key via the extension's
store and did not configure any host sites or substitute a clipboard writer.

- At 196 px, native Tab reached **Copy all pairs** from the active stash button without horizontal overflow.
- Native Space copied both pairs, announced the count, and left focus on the button.
- Native Ctrl+V into a separate plain-text field pasted both pairs in position order, preserving the leading zeros,
  embedded tab and newline, punctuation, and repeated key. There was no final newline.
- The host tab's text selection was unchanged by bulk copy. A new empty active stash exposed no bulk-copy action
  and left the clipboard unchanged.

This check did not exercise signed installation or other operating systems. Clipboard rejection is checked
with controlled test adapters rather than by altering the native clipboard service.
