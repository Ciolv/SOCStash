<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The [proposal](proposal.md) builds on the shipped toolbar permission flow and the activation coordinator's
document-scoped instrumentation connection. That connection currently has no capture handlers. The Blazor
sidebar manages site entries, and the shared Core has no shipped stash commands. The
[spike findings](../2026-12-22-validate-firefox-capture-foundation/findings.md) exercised fixture C# rules and IndexedDB
in a Developer Edition event page, not the product extension or ESR.

## Goals / Non-Goals

**Goals:** Keep browser APIs in Firefox adapters, application rules in shared C#, and persistent state
independent of sidebar and event-page lifetimes.

**Non-Goals:** Select a permanent background host, change the activation matcher, or build general-purpose
stash editing or lifecycle infrastructure beyond the workflow in the deltas.

## Decisions

1. **Keep capture tied to live authorization.** Extend the existing top-level instrumentation lifecycle,
   not the manifest's static content scripts. Scope selection listeners and the extension-owned overlay
   to the authorized document. Bind commands to the browser-supplied sender and document identity, not
   tab IDs or message-supplied URLs alone. Recheck current entry and grant at command ingress, including
   after cold initialization and before applying queued capture. On invalidation, remove listeners and
   discard drafts without writing to page-owned DOM. Distinguish invalidation from event-page teardown:
   only resume against fresh authorization, never automatically resend a save after a disconnect.
   A host-wide fallback for a narrower entry would violate the existing contract.
2. **Use one logical writer per profile.** Following
   [ADR 0002](../../../../adr/0002-background-coordinates-commands.md), register browser message listeners
   at event-page load and route commands to shared C# rules via a Firefox adapter. Qualify an on-demand
   C# WebAssembly host in the actual packaged extension on the configured ESR baseline before relying
   on it. If that path fails, record the failure and revisit hosting under ADR 0002 rather than moving
   writes into the sidebar or duplicating the rules in TypeScript. Keep runtime startup outside IndexedDB
   write transactions. The sidebar can send commands and observe snapshots, but never owns durable state.
3. **Order application operations at the transaction boundary.** Following
   [ADR 0003](../../../../adr/0003-store-active-stash-with-stashes.md), keep the stash records and active
   pointer in the same IndexedDB database. Within one read-write transaction, read the current state,
   apply the shared C# transition, and write its result. Do not await runtime startup or unrelated I/O
   between the transaction read and write. Store only current state. Initialize lazily when the sidebar
   first loads or when the first valid capture is applied, not while drafting. Store immutable IDs, stable
   unnamed display labels, counters, ordered pairs, capture metadata, and activity timestamps. Keep labels
   distinct without implying that users named the stashes. Use a clock port and a stable tie-breaker for
   equal activity times. Choose the active target inside the append transition, not when the overlay opens.
   Never store the active pointer in `storage.local`, which cannot share the same transaction.
4. **Publish only committed results.** Wait for transaction completion before sending confirmation and
   invalidating read views. An interrupted reply is not proof of failure or success. Surface the unknown
   result, refresh from storage, and do not replay a pending command automatically. Open views subscribe
   before their initial read and avoid rendering a stale snapshot over a newer refresh. Reopened views
   always read committed state. This avoids treating a message or the in-memory queue as a durable record.
5. **Keep presentation local and accessible.** Use the existing sidebar document and localized strings.
   Reuse site management alongside the stash view, rather than adding a panel per stash. The page shows
   capture feedback and the sidebar shows creation feedback without opening another surface. Render captured
   values and labels as text, not markup. Exercise keyboard focus, announced errors and status, and narrow
   layouts under WCAG 2, using GNOME guidance where compatible. Capture sends only the selected text, manual
   key, and slice metadata after an explicit save. Do not persist drafts or log captured values.

## Risks / Trade-offs

- **Packaged ESR hosting or profile installation differs from the spike.** Qualify the product package and
  extension identity in a dedicated persistent profile. Use a package accepted across restarts by the
  configured ESR build. A temporary install or Developer Edition rerun does not pass the restart check.
- **Suspension loses a reply or invalidates instrumentation.** Verify interruption before and after commit,
  then verify an already-open authorized document can capture after background wake without reintroducing
  capture on revoked or unsupported documents.
- **Browser selection APIs omit some visually selected content.** Verify reading order and whitespace on
  deterministic ordinary text, including text across elements. Do not claim form-control or widget fidelity.

## Migration Plan

Keep the existing extension ID and activation settings unchanged. Introduce a versioned database schema for
stash state with no legacy product stash data to import. Leave spike fixture profiles and databases separate.
A rollback to the activation-only build does not expose stash state and must not deliberately clear it.
