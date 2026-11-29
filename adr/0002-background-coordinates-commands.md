<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0002: Coordinate commands in the background

**Status:** Accepted for logical ownership; the Firefox C# hosting mechanism is open.

### Context

Capture and keyboard commands must work with the sidebar closed. Several windows may show
the same active stash. Both the sidebar and the Firefox background context can be torn down.

### Decision

Use one logical background coordinator per browser profile for durable commands. Route them
to the shared C# application rather than duplicating its rules in browser scripts. Publish
changes from committed state. Sidebar instances rehydrate on open and keep only presentation
state locally. Native operations still run in the context their API requires: for example,
clipboard writes remain in the sidebar under
[`BIND-02`](../docs/reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding).

### Alternatives and consequences

- **Sidebar-owned application:** straightforward for Blazor, but it would make page capture
  depend on a view being open or force policy into a second implementation.
- **Independent writers using transactional storage:** avoids one command entry point but
  requires more coordination across views and competing state changes. Revisit it if the
  preferred host cannot meet lifecycle constraints.

The coordinator simplifies ordering but cannot rely on a live runtime or an in-memory queue
for durability. Validate a packaged Firefox build with the sidebar closed, a cold or restarted
background context, and overlapping capture and stash lifecycle actions. The spike must prove
that the application can reuse its shared C# rules on this path; it does not select a permanent
background process. See [ADR 0003](0003-store-active-stash-with-stashes.md) for persistent state.
