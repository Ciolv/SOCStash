<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0003: Store the active-stash pointer with stashes

**Status:** Accepted.

### Context

[`STASH-03`](../docs/reference/requirements.md#stash-03-selecting-the-active-stash) requires a
single active stash and a selection that survives restart. Creating or removing a stash can
also change that selection. If the stash and active pointer are in different browser stores,
an interruption can leave a persisted pointer to a stash that never committed or no longer exists.

### Decision

Put the authoritative active-stash pointer and stash records in the same IndexedDB database.
Commit operations that change both in one transaction. Keep user settings, and no authoritative
stash pointer, in `storage.local`.

Store current state rather than an event log containing raw investigation data. Views refresh from
committed state; data held in the sidebar or coordinator is not authoritative. Other hosts can
choose another storage engine as long as the adapter preserves the application contract.

### Alternatives and consequences

- **Pointer in `storage.local`:** simple to read as a setting, but cannot participate in an
  IndexedDB transaction. A split would require a separate recovery protocol.
- **Event sourcing:** can help with replay or history, but complicates expiry and deletion
  because earlier events can retain captured values. MVP does not need that history.

The persistence contract needs to express changes to the stash and its active pointer together.
Test interruption before and after commit. This decision does not create a cross-store
transaction for future operations that also change user settings.
