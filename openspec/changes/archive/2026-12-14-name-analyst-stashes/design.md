<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

[StashCommands] allocates a number from the current list, and [StashPanel] formats labels from that number.
The panel sends commands to the Firefox background, where [the store] runs each Core transition inside one
IndexedDB transaction. Capture replies expose the receiving stash's number but not its display name.
See the [proposal](proposal.md) and [spec delta](specs/analyst-stashes/spec.md) for the scope.

## Goals / Non-Goals

**Goals:** Keep identity, validation, and activity rules in Core. Reuse the committed-state refresh path and
make native sidebar close an explicit rename lifecycle case.

**Non-Goals:** No separate name store, new permission, or hostname lookup for rename. Do not repair unrelated
pair editor teardown in this change.

## Decisions

### Store the optional name and creation high-water mark with the stashes

Keep the user name as nullable metadata separate from the immutable stash ID and number. Store the last issued
number in the existing stash snapshot and advance it in the same transaction that creates the stash. This keeps
creation safe across windows and avoids deriving a reused number from the surviving rows. All other commands
must carry the high-water mark forward unchanged.

Run rename through the existing dispatcher and transaction. Target the immutable ID and compare the expected
committed name before changing it. Reject stale or missing targets without recreating a stash. Change the name
and activity together when the normalized name actually changes, using the existing controlled clock.
Keep stored pair order and the list's existing activity-based sort rather than adding a name sort.

### Use the committed label at each interaction boundary

For the panel and capture feedback, localize the numeric fallback only when the committed user name is absent.
Use localized sentence templates that accept a full label rather than templates containing hard-coded
`Stash {0}` fragments. Resolve capture identity from the same commit reply that supplies its outcome, never
from a later read of the active pointer. Render the label as text in Blazor and capture prompts, not as markup.
Keep custom names and draft data out of other instrumentation messages.

### Keep the editor tied to the initiating row and its sidebar lifetime

Add a separate, localized Rename action and support double-click on the label without firing the row's
selection action on the first click. Keep one editor per view and restore focus by stash ID after a commit
or cancel, even if an activity update moves the row. Preserve normal keyboard traversal.
Handle action-triggered interruptions before ordinary blur so an invalid draft cannot revert on blur and then
let the competing action proceed. Reuse the pair editor's existing interruption checks when entering rename.

Do not depend on deferred Blazor blur callbacks for native close. Send rename input updates in order over a
panel-owned runtime port as input occurs, without saving a name on every keystroke. Let the background finish
the last delivered draft on disconnect using the same transactional rename command. Serialize explicit save,
cancel, and disconnect handling for each edit session so a late disconnect cannot replay a completed or
canceled edit. Keep draft state separate from committed stash snapshots and scope it to the originating editor.
For close-time invalidation or failure, retain a one-shot notice and any recoverable draft in extension
session state for the next opening of the originating sidebar. Never reopen the sidebar to display feedback.

## Risks / Trade-offs

- **Native panel teardown can bypass ordinary blur:** The [pair-editing findings] document lost drafts on close.
  Verify the native close path in packaged Firefox ESR, including an immediate close after the last input.
  Do not treat rendered blur tests as evidence for teardown behavior.
- **Two windows can edit the same stash:** Commit against the expected name and report a conflict without
  dropping the losing draft. Other changes to the stash, such as a new pair, must survive the rename.
- **Long or duplicate labels can obscure controls:** Keep controls available at native minimum width.
  For duplicate names, retain row metadata and keep actions bound to stash IDs rather than displayed text.

## Migration Plan

Read an absent name as unnamed and initialize an absent counter from the highest existing stash number.
Keep existing IDs, numbers, and pair metadata. The next creation writes the new counter through the existing
transaction. No IndexedDB version upgrade is needed for these fields in the stored JSON. An older extension
build does not understand the fields and can drop them on a write. Retain the current-format data if a
rollback must preserve custom names and the high-water mark through a downgrade.

[StashCommands]: ../../../../src/SOCStash.Core/Stashes/StashCommands.cs
[StashPanel]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[the store]: ../../../../src/SOCStash.Firefox/scripts/stashes/store.ts
[pair-editing findings]: ../2026-12-08-edit-captured-pairs/findings.md
