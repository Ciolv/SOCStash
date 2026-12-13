<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

See [the proposal](proposal.md) for scope and current evidence. The [stash panel] already renders
focusable rows keyed by capture sequence inside each stash, with interactive controls and selectable
key and value text. Its existing [sidebar module] handles DOM interactions and committed-state notifications.
The [manifest] does not currently request clipboard access.

## Goals / Non-Goals

**Goals:** Make the write testable at the Firefox boundary and keep keyboard decisions and pointer timing
close to the browser events that supply selection and click state.

**Non-Goals:** Do not create a clipboard history, persist feedback or gesture state, or route a read-only
action through stash mutation dispatch.

## Decisions

1. **Copy committed data, not rendered text.** Resolve the target from the panel's current committed view
   using stash ID and capture sequence. For deferred pointer input, retain the displayed key and value as
   well, and discard the intent if the row is no longer visible or no longer matches at dispatch. Never
   retarget to another pair after a deletion, renumber, edit, or stash switch. Construct the single-pair
   payload from the stored strings, not the DOM presentation or unsaved editor text. No Core state or
   IndexedDB write is required.
2. **Handle input arbitration in the sidebar document.** Reuse the row focus and explicit edit controls.
   Inspect selection and interactive targets before intercepting the native shortcut or scheduling a
   qualified click. Leave native copy handling in place for actual selections and editors. Cancel pending
   pointer copy on a qualifying second press before the double-click edit handler runs, and on invalidation
   or disposal. Waiting for the double-click event alone is too late if a timer has already fired.
3. **Keep the system-interval clause intact.** Start by verifying whether a supported Firefox ESR sidebar
   API can determine the system interval or establish equivalent single-click confirmation. Verify against
   a non-default system setting as well. DOM click count and double-click events report gestures, not the
   configured interval before a second press. If binding cannot be verified, record the evidence and propose
   a separately reviewed revision of `USE-02 §6` before shipping pointer copy. Do not silently substitute
   a fixed timeout or claim full `USE-02` coverage from the keyboard path.
4. **Write only in the Firefox panel.** Call the browser clipboard API through a narrow sidebar adapter
   and request the write-only capability specified by `BIND-02 §7`. Avoid a content-script bridge,
   background clipboard writes, and clipboard read permission. Keep Firefox dependencies outside Core.
5. **Keep feedback local and accessible.** Use a localized, non-modal live status for success and an
   accessible error for failure. Keep the written value separate from the abbreviated status preview.
   Use controlled time for feedback dismissal, and ensure an older result or timer cannot replace or clear
   newer feedback. Keep feedback independent of removal undo so copying never dismisses an undo.

## Risks / Trade-offs

- The system interval may not be observable by a Firefox extension. The first verification task determines
  whether the pointer contract can be implemented as written. Keyboard copy can be verified independently.
- A rendered workflow with an injected writer verifies intent and payload, not manifest permission or an
  operating-system paste. Check delayed writes and pasted output in a packaged Firefox ESR sidebar.
- Keys and values can contain long text. Preserve the existing selectable text and focus at the 196 px
  baseline, wrap feedback in the panel, and verify that visual ellipsis does not truncate the payload.

## Migration Plan

There is no persisted state migration. Deploy the panel and manifest together. Reverting the slice removes
the clipboard binding and restores the previous sidebar without rewriting captured data.

[stash panel]: ../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[sidebar module]: ../../../src/SOCStash.Firefox/scripts/stashes/sidebar.ts
[manifest]: ../../../src/SOCStash.Firefox/wwwroot/manifest.json
