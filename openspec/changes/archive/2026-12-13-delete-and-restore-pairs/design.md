<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Stash commands are pure state transitions with controlled time. The Firefox adapter serializes commands in an
IndexedDB transaction and broadcasts committed changes. Duplicate resolution already renumbers positions while
preserving the capture counter. Only the active stash currently renders pairs.

## Goals / Non-Goals

**Goals:** Keep durable mutations atomic and undo state local to the initiating sidebar. Make the UI operable at
narrow widths and with keyboard and assistive technology.

**Non-Goals:** Clipboard operations, stash expiry, and pin management remain separate slices.

## Decisions

- Add shared delete, clear, and restore transitions and reuse the existing renumbering operation. Restore sorts by
  immutable sequence and recalculates positions. Inserting at a stale position was rejected because independent
  undos after intervening deletions would not reliably restore capture order.
- Return the deleted snapshot only after its transaction commits. Each sidebar owns its own temporary undo entries
  and timers. Persisting undo was rejected because it must end when that sidebar closes or reloads.
- On undo, atomically replace any current same-stash key and value duplicate with the original snapshot. Keeping the
  newer capture would prevent recovery of the original metadata, while retaining both would violate deduplication.
  The newer sequence remains consumed and the capture counter does not decrease.
- Validate identity and expected state inside each transaction. Clear confirmation must be revalidated against the
  confirmed contents to avoid silently clearing a concurrently changed stash. Failures are reported without success
  feedback. The existing change broadcast refreshes all open views after successful writes.
- Offer an accessible way to inspect inactive stash contents without selecting them. Keep deletion controls and
  confirmation localized, and resolve any open edit before destructive actions.
- Keep independent timers in a stack manager, resetting all on hover and expanded view. A scrollable expanded list
  exposes every pending action, while dismissal never mutates durable state.

## Risks / Trade-offs

- [Concurrent capture or edit] → Revalidate inside the transaction and report conflicts, rather than replaying writes.
- [Transient undo loss] → Treat closing the sidebar as final, as required, without persisting toast state.
- [Requirement conflict] → Update `CAP-07 §3, §5` to express sequence-based restoration before implementation.
- [Narrow sidebar and keyboard] → Exercise collapsed and expanded stacks in rendered Firefox-width workflows.
