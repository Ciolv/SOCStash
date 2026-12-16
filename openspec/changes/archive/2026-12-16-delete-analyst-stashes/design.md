<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

[StashCommands](../../../../src/SOCStash.Core/Stashes/StashCommands.cs) owns identity, numbering and expiry rules.
[StashDispatch](../../../../src/SOCStash.Firefox/Stashes/StashDispatch.cs) applies those rules inside the
[IndexedDB transaction](../../../../src/SOCStash.Firefox/scripts/stashes/store.ts). The sidebar already has a
clear confirmation and removes stale controls on expiry. See the [proposal](proposal.md) for motivation.

## Goals / Non-Goals

**Goals:** Keep deletion rules in Core and reuse the transactional state and sidebar refresh paths.
Make the confirmation describe exactly the state the analyst can authorize for deletion.

**Non-goals:** A tombstone or history store, bulk stash deletion, or changes to pair removal and retention rules.

## Decisions

1. **Use a separate command in the existing transaction.** Keep `stash-delete` as single-pair deletion and add a
   dedicated whole-stash command originating in the sidebar. After ordinary retention evaluation, compare the
   confirmed ID, name, pin state, pair contents, and active status with storage. Do not compare the activity time
   alone as evidence of changed contents. Checking only the pair count would miss a concurrent edit or a pair
   replacement. Return missing or conflict without applying the requested deletion if the comparison fails.

2. **Reuse fresh-stash creation, not selection.** Capture the numbering high-water mark before removing the target
   so legacy state without the counter does not reissue the highest number. For active deletion, create the
   replacement in the same resulting state and propagate its creation outcome through dispatch. Keep other stashes
   byte-for-byte unchanged by deletion. A follow-up read to repair the pointer would expose an invalid intermediate
   state and would not satisfy [ADR 0003](../../../../adr/0003-store-active-stash-with-stashes.md).

3. **Keep the target draft until the deletion commits.** Use the sidebar's existing interruption markers to avoid
   saving a target draft just because focus moved to confirmation. The warning makes confirmation an explicit
   choice to abort that draft under `STASH-09 §5` and `CAP-06 §17`, rather than treating it as generic blur.
   Prevent the rename session from persisting the target draft as part of this flow. For an editor on a surviving
   stash, use the normal interruption path. Its successful save is edit activity, not deletion activity.

4. **Reuse the removal refresh path across views.** Generalize removed-stash cleanup currently used for expiry
   instead of adding a second synchronization protocol. Invalidate target confirmations, editors, pending copies,
   and pair undo without disturbing another stash's controls. Restore focus only if the removed interface owned it.
   Reuse localized confirmation and creation feedback, and report success only from a committed result.

## Risks / Trade-offs

- A capture can arrive while confirmation is open. Recheck in the write transaction and ask for fresh
  confirmation instead of deleting newly captured data. If deletion wins first, later capture uses the committed
  current active stash.
- Expiry or a competing delete can remove the target first. Generalized cleanup invalidates stale controls, and
  the command must not recreate or retarget the removed stash.
- The write can commit before a reply reaches the initiating view. Do not retry destructive mutations automatically.
  Rehydrate from storage so a lost reply cannot lead to a second deletion or replacement.

## Migration Plan

No schema migration is required. Existing records keep their shape and legacy numbering remains monotonic.
Rolling back the feature removes the control but does not restore previously deleted data.
