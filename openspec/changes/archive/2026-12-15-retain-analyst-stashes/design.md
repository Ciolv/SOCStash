<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

See the [proposal](proposal.md) and [spec delta](specs/analyst-stashes/spec.md).
[StashCommands][commands] already owns activity timestamps and stash numbering via `TimeProvider`.
[StashDispatch][dispatch] bridges background commands into shared rules and [the store adapter][store] commits
the current snapshot in one IndexedDB transaction. [ADR 0003][adr] puts settings in `storage.local` and keeps
stashes and their active pointer in one database. The sidebar currently renders by recency and refreshes on
`stash-changed`.

## Goals / Non-Goals

**Goals:** Apply the same retention rules from both capture paths and all sidebar paths. Keep one valid active
pointer and make committed changes visible across windows.

**Non-Goals:** No permanent background timer, new storage engine, cross-store transaction, or changes to the
capture authorization and clipboard binding models.

## Decisions

1. **Evaluate retention in Core at the transaction's ordered point.** Use a single clock reading to evaluate
   the current snapshot before applying a read or a stash command. Do not let stale targeted commands revive
   expired stashes or accidentally operate on the replacement. Preserve the high-water stash number before
   filtering legacy records. If the active stash expired, create a fresh active stash in the same commit, or
   let an explicit successful create supply it without allocating twice. Carry a distinct creation result for
   existing active-stash feedback rather than interpreting any changed read as initialization. Commit a
   retention change even if the requested target is gone, and broadcast only after the transaction completes.
   Running a separate cleanup transaction would allow interleaving between expiry and capture.

2. **Persist desired pin state rather than a blind toggle command.** The sidebar offers a toggle, but the
   request identifies the stash and the desired state. Repeating an already applied request is a no-op, so a
   retry cannot flip the pin or extend retention. On a committed change, update activity without changing
   selection. Sort the flat view by pin state, then the existing recency and tie-break keys. Reconcile activity
   updates for existing actions against `STASH-07 §3` and preserve activity-free reads and clipboard operations.

3. **Read the authoritative setting through the Firefox background.** Add a localized retention field in the
   sidebar. Validate in the UI for feedback and in the background before persisting a save. Use the specified
   default when the stored value is absent or invalid, not when reading storage fails. Order setting saves and
   stash evaluations in the background so a save cannot race a later transaction using the former setting.
   Refresh views after a committed setting change and stash evaluation. If evaluation fails after the setting
   saves, the saved policy still governs the next evaluation. No rollback protocol spans the two stores.
   A per-view setting cache would make competing windows disagree.

4. **Use visible-view deadlines as refresh triggers, not as the authority.** Return the nearest deadline for a
   surviving unpinned stash. Reschedule an open sidebar on refresh and evaluate again when the view regains
   visibility or resumes after a timer delay. At interaction time reject expired snapshot targets rather than
   relying on a timer firing exactly on time. Evaluate existing stash state on activation UI interactions too,
   without initializing a fresh profile solely because the toolbar opened. Remove stale row controls, drafts, and
   undo entries and cancel queued copies without retargeting them. Keep clipboard writes in the sidebar and
   preserve native text-copy precedence. Background-only timers cannot survive teardown or shutdown.

## Risks / Trade-offs

- **Saved investigations can age out on upgrade** → Make this explicit in the user-facing retention guidance.
  Verify legacy fixtures before packaged testing. Expiry itself stays silent under `STASH-07 §7`.
- **Multiple views may cross the same deadline** → Rely on serialized IndexedDB mutations for identity and
  pointer changes and verify that concurrent capture and cleanup never create multiple replacements.
- **An expiry refresh can remove a focused row** → Reuse the sidebar's focus restoration and editor lifecycle
  where the target survives. If it does not, return focus to a surviving logical control without announcing
  expiry or saving the stale draft into another stash.

## Migration Plan

Add the pin field with a false default when missing. Preserve existing activity timestamps, identifiers,
pair order, and number history. The first evaluation applies the saved duration or its default to existing
data. There is no separate rewrite of IndexedDB and a rollback cannot recover expired records.

[adr]: ../../../../adr/0003-store-active-stash-with-stashes.md
[commands]: ../../../../src/SOCStash.Core/Stashes/StashCommands.cs
[dispatch]: ../../../../src/SOCStash.Firefox/Stashes/StashDispatch.cs
[store]: ../../../../src/SOCStash.Firefox/scripts/stashes/store.ts
