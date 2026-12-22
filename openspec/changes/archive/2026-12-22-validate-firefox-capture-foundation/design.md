<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

See [proposal.md](./proposal.md) for the scope. The existing profile smoke test checks that SOCStash is enabled
after reopening Firefox. It does not observe document execution or background command recovery.
[ADR 0002](../../../../adr/0002-background-coordinates-commands.md) leaves the Firefox C# hosting mechanism open.

## Goals / Non-Goals

**Goals:** Make document execution, the shared C# command path, and the IndexedDB commit boundary independently
observable in a packaged fixture build.

**Non-Goals:** Select a permanent background host, finalize the stash schema, or ship prototype commands or UI.

## Decisions

1. **Observe document entry, not just capture output.** Use a harmless entry probe that does not read or modify
   page content. Grant one fixture host through a user action, then compare matching and nonmatching documents,
   including documents that differ only by query string. Use a matching positive control in each run and check
   both already-open and newly loaded documents. A probe that runs and then returns early is a failed
   `CAP-01 §1` check, even if it emits no capture. Prefer this to testing the matcher alone, which does not
   show what Firefox executes. Treat a conflict with `BIND-01 §5–6` as a finding, not a requirement change.
2. **Exercise one shared C# command path from a cold background.** Route fixture-only append and select commands
   through the background coordinator. The minimum observable rule is that the append goes to the stash active at
   the command's serialization point. Seed two stashes and test both orderings of overlapping append and select
   operations. Use xUnit with controlled adapters for the application behavior and packaged Firefox for the real
   runtime and storage path. A sidebar-hosted command or a TypeScript copy of the rule would not test ADR 0002.
3. **Observe transaction outcomes directly.** Following
   [ADR 0003](../../../../adr/0003-store-active-stash-with-stashes.md), keep stash state and the active pointer in one
   IndexedDB database. Include a fixture operation that updates both atomically. Use explicit checkpoints to
   distinguish interruption before commit from interruption after commit but before notification. After a cold
   restart, read committed state afresh rather than relying on an in-memory queue or a sidebar cache.

## Risks / Trade-offs

- **Probe silence can look like inertness.** If the positive control or observation channel fails, mark the run
  inconclusive. Record the browser version, permission state, and fixture cases with the result.
- **A browser restart can hide the background lifecycle being tested.** Verify that a new background instance
  handles the command with the sidebar closed. Record separately whether Firefox itself was restarted.
- **Native interactions may not be automatable.** Reuse the dedicated profile documented in
  [ADR 0005](../../../../adr/0005-separate-workflow-and-firefox-binding-tests.md). Record reproducible manual checks
  where Playwright cannot drive or observe the native behavior. Do not treat a fixture workflow as native evidence.

## Migration Plan

No production rollout or data migration. Keep the prototype and its data isolated from release builds and personal
profiles. Document the results before disposing of the fixture data.
