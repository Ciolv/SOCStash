<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

[StashPanel] renders the active and inspected stashes from the latest applied committed snapshot.
[Single-pair copy] already uses panel-local clipboard interop and view-local feedback. A separate bulk button
can reuse that path without inheriting the click delay used to distinguish single-pair copy from editing.

## Goals / Non-Goals

**Goals:** Use one consistent read of the active stash, one clipboard write, and the same feedback lifecycle
as single-pair copy. Keep the output rule independent of browser code.

**Non-Goals:** No new clipboard abstraction, background message, persisted field, or data migration.

## Decisions

### Bind the button to the rendered stash

Place a native button in the active stash's inline details, separate from the pair rows and the destructive clear
control. Use the existing responsive action layout and localized text, with no new global shortcut.
On activation, check the rendered stash ID against the latest applied active ID and require a nonempty pair set.
Build the payload and count from that same snapshot before awaiting the write. Reading from the DOM would lose
fidelity, and resolving an unbound action against whichever stash is active could copy a different investigation.

Copy does not invoke edit or other mutation commands. It reads committed values only. Normal editor focus-loss
behavior stays independent, so a save already reflected in the snapshot is included and an uncommitted draft is not.

### Share the formatting rule and reuse the panel adapter

Keep literal formatting in a small browser-independent Core formatter for both copy paths. Bulk formatting orders
by `Position` and joins the same per-pair output with explicit LF, not the environment's line ending.
Leave empty-state and active-target checks in the component. Do not scrape rendered text or add a background route.
Reuse [the Firefox clipboard adapter] for one immediate write from the panel.

### Make copy feedback belong to the initiating operation

Reuse the existing notice lifetime, clock, and live regions. Supply localized bulk success and failure messages
with singular and plural counts from the captured payload. Keep the notice and error local to the initiating view.
A newer copy supersedes pending feedback in that view. It does not report success until its write resolves.

On bulk button activation, clear still-pending single-pair pointer timers in the existing adapter before dispatching
the bulk write. This prevents a click made earlier from writing later while leaving the rules for single-pair
gestures intact. A write already dispatched to the system clipboard cannot be recalled.

## Risks / Trade-offs

- **A refreshed stash switches just before activation:** Check the bound stash ID before writing, and never
  substitute the newly active stash for a stale target. A later refresh cannot change an in-flight payload.
- **Multiline values can look like several pairs:** Preserve them literally and use the number of captured pairs
  rather than the number of output lines for feedback. Do not present clipboard text as a round-trip format.
- **Localized action or status text can exceed the sidebar width:** Allow wrapping and verify keyboard access
  and focus visibility at 196 px with the existing rendered Firefox fixture and the native Firefox sidebar.

## Migration Plan

None. The change reads the existing stash model and leaves persisted state unchanged on deployment or rollback.

[StashPanel]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[Single-pair copy]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.Copy.cs
[the Firefox clipboard adapter]: ../../../../src/SOCStash.Firefox/scripts/stashes/sidebar.ts
