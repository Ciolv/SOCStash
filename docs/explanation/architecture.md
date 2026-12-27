<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Architecture

SOCStash uses **hexagonal architecture for dependency boundaries** and **vertical slices for feature
organization**. Firefox is the first host for a shared C# application. A Chromium extension or a
desktop app can reuse the same application behavior without inheriting Firefox's APIs, storage,
or UI. The MVP runs locally as one extension, not as a set of services.

The [requirements](../reference/requirements.md) define behavior. The
[tech stack](../reference/tech-stack-reference.md) lists technologies and versions.
The [architecture decision records](../../adr/README.md) explain the choices and alternatives.

### Goals and constraints

- **Keep investigations on-device.** Captured values and stash contents stay local. The extension
  does not send them to a remote service.
- **Share the C# application across hosts.** Keep product rules out of browser scripts and UI
  components. Write DOM and browser API integration in TypeScript where needed and compile it
  to JavaScript for the browser.
- **Keep capture independent of the sidebar.** Closing the sidebar or restarting a background
  context must not by itself make a committed stash disappear or change the active stash.
- **Respect the host page.** Instrument only eligible documents, read page content without
  altering page-owned DOM, and render overlays only in extension-owned UI.

### Project boundaries

| Project                    | Owns                                                 | May use                      |
| -------------------------- | ---------------------------------------------------- | ---------------------------- |
| `SOCStash.Core`            | Application rules, data and ports by feature         | .NET without host or UI APIs |
| `SOCStash.Browser.Common`  | Reusable Razor controls and their presentation data  | Core and Blazor              |
| `SOCStash.Browser.Firefox` | Sidebar, extension assets and browser adapters       | Common and Core              |

Use Common for controls such as import reviews, confirmations and feedback that receive data and
callbacks from the host. A browser host supplies styles, the icon sprite at `icons/lucide.svg`,
localized messages and callbacks for browser operations. Keep direct JavaScript calls in the host.

Firefox shares file input and JSON download handling in `scripts/file-transfer.ts`. Importers choose
strict UTF-8 decoding for preferences, statistics and analysis templates. Site and group imports retain
the browser's replacement decoding. Each feature validates its own document and decides when to write.
A download link starts an export without confirming its outcome. Export before template deletion requires
Firefox download permission and a completed save. See `file-transfer.test.ts` and `template-download.test.ts`.

Within Core, the [architecture tests][slice-tests] allow dependencies from left to right, including
skipping a slice. For example, Workspace can compose stash and language operations, while neither
of those slices may call Workspace.

```text
Workspace --> Templates --> Languages --> Stashes
```

See the [code map](../reference/code-map.md) for entry points and tests by task.

### Ports, adapters, and host responsibilities

This diagram traces a stash command at runtime. The host owns the transaction and supplies the
current state to Core. Core decides the outcome without calling the host or accessing storage.
See [ADR 0001](../../adr/0001-hexagonal-architecture-and-vertical-slices.md).

```mermaid
flowchart LR
    subgraph Firefox["Firefox host"]
        Page["Page adapter"]
        Sidebar["Blazor sidebar"]
        Background["Background coordinator"]
        Store["store.ts"]
        Dispatch["StashDispatch.Apply"]
        Database[("IndexedDB")]
    end
    Core["Core.Workspace.StashTransaction"]
    Page -->|"Capture input"| Background
    Sidebar -->|"Stash command"| Background
    Background -->|"Dispatch"| Store
    Store <-->|"Read and commit"| Database
    Store -->|"JSON"| Dispatch
    Dispatch -->|"State and request"| Core
    Core -->|"Reply"| Dispatch
    Dispatch -->|"JSON"| Store
    Store -->|"After commit"| Background
    Background -->|"State changed"| Sidebar
```

- The **page adapter** reads DOM selections and candidate fields and renders extension-owned
  overlays. It passes capture input inward. It does not choose a stash or write to storage.
- The **background coordinator** is the entry point for durable commands. It routes commands
  to the C# application even when no sidebar is open. The coordinator is restartable and does
  not keep the authoritative state in memory.
- The **sidebar** renders committed state and sends user actions. Drafts and pickers may live in
  memory, but the view rehydrates on open. Clipboard writes happen in the sidebar, as required by
  [`BIND-02`](../reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding).
- The **Firefox binding** handles permissions, injection, tab and navigation events, and native
  sidebar behavior. The background loads the .NET runtime on demand for stash commands.
  See [ADR 0002](../../adr/0002-background-coordinates-commands.md).

**Enable on this site** runs in the Firefox toolbar popup. The click requests host access and
closes the popup. The background keeps the confirmed site pattern and tab and document identifiers
in session storage while Firefox prompts. It checks the grant and the original document before
saving the site. Only a matching, authorized document receives the success toast. The sidebar
manages entries. See [ADR 0004](../../adr/0004-activate-sites-from-the-sidebar.md) and
[ADR 0006](../../adr/0006-check-document-urls.md).

### Feature slices

Group use cases that manage the same state or enforce the same rules. Keep them separate when
they answer different product questions, even if they ship in the same increment.

When adding a feature slice, define [slice-specific ArchUnitNET tests][slice-tests] in the
same change so its dependency boundaries are checked alongside the implementation.

[slice-tests]: ../how-to-guides/run-architecture-and-mutation-tests.md#add-rules-for-new-slices

- **Site Activation (`CAP-01`):** owns the allowlist and the decision to instrument a document.
  Access can change without collecting anything, so site activation is separate from capture.
- **Capture (`CAP-02`–`CAP-05`):** selection and highlighted-field capture are two ways to produce
  a candidate pair. Both use the same stash operation. Capture does not own the active stash,
  ordering, or duplicate rules.
- **Stashes (`STASH-*`, `CAP-06`, `CAP-07`, `GRP-01`):** owns stash identity and lifecycle, active
  selection, pair edits and deletion, pinning, expiry, and resume. Accepting a resume offer uses
  the same activation operation as a manual switch.
- **Grouping (`GRP-02`-`GRP-04`):** owns URL group definitions, aliases, derived membership, and
  display preferences. Grouping changes where a stash appears, not its contents or whether it
  is active.
- **Copy and Templates (`USE-02`, `USE-03`, `TPL-*`):** owns verbatim copy, filled template output,
  and saved template management and interchange. These workflows produce output without mutating
  the source stash.
- **Language Pools (`LANG-*`):** owns pool membership and defaults, group-to-pool assignment,
  and effective stash language. Templates uses this context to choose one eligible source per copy.
  The placeholder parser supplies boundaries to the language registry, keeping dialect-specific
  syntax checks and highlighting in the same adapter as literal formatting. These checks use
  source text alone and never receive stash data.

[Resume](../reference/requirements.md#grp-01-offer-to-resume-a-stash-on-return-to-its-site)
belongs to Stashes: a tab switch or new document can trigger a non-modal offer to activate the
matching stash, but only accepting the offer activates it. Its match key identifies a particular
investigation and differs from the URL pattern used to group stashes. The C# application decides
eligibility. The Firefox background routes the offer to the sidebar for the active tab in that window.
The website receives no investigation details or controls.

The sidebar and browser bindings are not feature slices. A browser binding, a SIEM detection
profile, and a query formatter are separate extension points, not one universal adapter.

### URL groups and language choices

Group membership and site access use the same Firefox pattern expansion and document matching functions.
This keeps scheme, port, path and query handling consistent with [ADR 0006](../../adr/0006-check-document-urls.md).
Core `GroupPrecedence.Order` ranks the expanded patterns by literal host length, literal path length,
fewest wildcards and ordinal pattern text. The first matching entry owns the URL. Membership grants no access.

The sidebar calls `StashDispatch` synchronously through Blazor when projecting groups and reviewing preferences.
For each settings snapshot, `LanguageContext.ChoiceTable` supplies the registered choices for each pool
and the union for unassigned stashes. An assigned empty pool stays empty. Firefox handles the settings lock,
storage and failed override retries. The table stays local to the operation so edits use current settings.

Background capture and field suggestions use the standalone .NET runtime to order competing groups.
The retention queue reserves the capture's position before resolving groups. This prevents a later
stash switch from overtaking a capture during a cold runtime start. Dispatch rechecks access after
preparation and before committing. The page adapter still checks the authorized route synchronously
without loading a .NET runtime. See `detected-capture-adapter.test.ts` for delayed loading and
`kibana-persistence.spec.ts` for captures on overlapping patterns.

### Durable state and capture flow

A single-page app can change its URL without replacing the document. For selection and detected
capture, the [coordinator](../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator.ts)
checks the current top-level frame against the sender's document ID and the full URL at capture time.
Firefox can report an older sender URL, so only its origin is used. See
[ADR 0006](../../adr/0006-check-document-urls.md) for the authorization and provenance checks.

The Firefox [store adapter](../../src/SOCStash.Browser.Firefox/scripts/stashes/store.ts) loads the
.NET export before opening the IndexedDB transaction. Inside the read callback it calls
[StashDispatch.Apply](../../src/SOCStash.Browser.Firefox/Stashes/StashDispatch.cs) synchronously.
This C# method converts JSON to a typed request for
[StashTransaction](../../src/SOCStash.Core/Workspace/StashTransaction.cs) and serializes the reply.
Awaiting unrelated work inside the callback can close the transaction before the write.

The store writes state only when the reply marks it changed. A regular stash read can initialize
or prune state, so use a preview operation for reviews. The store resolves the request on transaction
completion. The host can then report success and notify open views. A closed view reads committed
state when reopened.

IndexedDB stores stashes and the authoritative active-stash pointer together so operations can
update them in a single transaction. `storage.local` holds user settings only. Group membership
and effective stash language are derived, not alternate sources of truth. Use transactional current
state, not a replay log of raw captures that could outlive expiry or deletion. See
[ADR 0003](../../adr/0003-store-active-stash-with-stashes.md).

### Verification and open risks

- **xUnit** covers C# use cases and rules without a browser, using controlled time and test adapters.
- **bUnit** covers Blazor rendering, component interactions, and validation.
- **Vitest** covers TypeScript adapter logic in unit tests that run without Firefox.
- **Playwright** covers browser-rendered workflows on deterministic fixture pages, including
  keyboard and pointer interaction and sidebar layout.
- **ArchUnitNET** enforces dependency rules, including the absence of host dependencies in the core.
- **Packaged Firefox checks** verify native permission prompts, injection, sidebar and background
  lifecycle, and clipboard behavior.

Playwright tests with a fixture host cannot verify a Firefox binding. For local packaged-extension
tests, Playwright launches a dedicated persistent Firefox profile with SOCStash already installed.
CI does not depend on that profile. Native interactions that Playwright cannot drive are checked
manually or with separate Firefox tooling. See
[ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md).

Three early experiments test the assumptions behind this design:

1. **Exact document matching:** show that a page covered by a broad grant but rejected by the
   allowlist never runs extension code. Reconcile `CAP-01` and `BIND-01` if the current
   registration approach cannot meet this guarantee.
2. **Background hosting and durability:** capture with the sidebar closed, interrupt and restart
   the background, and verify that committed captures survive and the active pointer still
   resolves to a stash.
3. **Local Firefox test profile:** verify that Playwright can reopen the profile with the current
   extension build, and establish which native Firefox interactions it can automate.

The first end-to-end slice is **enable a fixture site → capture selected text → switch stashes →
restore from storage**. It does not depend on `PLAT-01` or a KQL formatter. As click capture and
the wider sidebar are implemented, verify the `CAP-03` 50 ms scan budget and `USE-01` behavior at
1,000 pairs separately.

### Future integrations

Keep the boundaries now without building services for the wishlist. Sync, telemetry, the
companion app, MCP, and LLM integrations should receive narrowly scoped data through explicit
interfaces, not direct access to the stash store. Alert names, base URLs, notes, and template
bodies can be sensitive even when captured values are absent. Any future decision about what may
leave the device must be made explicitly before those features ship.
