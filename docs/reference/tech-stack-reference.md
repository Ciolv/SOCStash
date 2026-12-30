<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Tech Stack

Versions and components used in SOCStash.
For the reasoning behind these choices, see [Architecture](../explanation/architecture.md) and the
[architecture decision records](../../adr/README.md).

### Runtime and language

| Component  | Version  | Notes                                |
| ---------- | -------- | ----------------------------------- -|
| .NET SDK   | 11.0.1xx | See [global.json](../../global.json) |
| C#         | 15       | Application and UI                   |
| TypeScript | 5.9.3    | Browser and DOM adapters             |

### Client

| Component                       | Version          | Notes                                |
| ------------------------------- | ---------------- | ------------------------------------ |
| Blazor WebAssembly (standalone) | 11.0.0           | UI rendered in the extension sidebar |
| Browser extension platform      | Manifest V3      | Native `browser.*` API with Promises |
| Browser                         | Firefox 153.8.0  | ESR release; minimum supported       |
| UI styling                      | Hand-written CSS | Shared Razor controls in Common      |

The [shared Markdown preview](../../src/SOCStash.Browser.Common/MarkdownPreview.razor) renders a small
subset with Razor text encoding. The notebook and report workflows require no remote renderer or HTML injection.

The [Firefox TypeScript configuration](../../src/SOCStash.Browser.Firefox/tsconfig.json) targets
ES2024 for this browser baseline.

### State and storage

| Component          | Version                           | Notes                                                      |
| ------------------ | --------------------------------- | ---------------------------------------------------------- |
| State management   | In-memory state container service | Non-authoritative view state, in-process                   |
| Persistence        | IndexedDB                         | Stashes, active-stash pointer, query templates, statistics |
| Extension settings | `storage.local`                   | Settings, templates and local statistics pointers          |

The active-stash pointer is stored in the same IndexedDB database as the stashes, so operations
that change both can commit them in one transaction. See
[ADR 0003](../../adr/0003-store-active-stash-with-stashes.md).

Statistics replacements stage counts in the stash database. One `storage.local` write publishes
the new identifier together with any imported settings and template library pointer. Reviews
read published counts without changing stashes. The next stash transaction folds them into
the workspace and discards any unpublished stage.

### Testing

| Component   | Version | Notes                             |
| ----------- | ------- | --------------------------------- |
| xUnit v3    | 3.2.2   | Unit and application tests        |
| bUnit       | 2.15.2  | Blazor component tests            |
| Vitest      | 5.1.2   | TypeScript adapter unit tests     |
| Playwright  | 1.65.2  | Browser workflow tests            |
| ArchUnitNET | 0.13.5  | Architecture dependency tests     |
| Stryker.NET | 5.2.0   | On-demand Core mutation testing   |

See [Run architecture and mutation tests](../how-to-guides/run-architecture-and-mutation-tests.md)
for commands and how to interpret the results.

The local and CI package check uses WebDriver BiDi to install the unsigned development ZIP temporarily.
Only the optional restart check needs a dedicated persistent Firefox profile with signed SOCStash installed.
See [Run browser tests](../how-to-guides/run-browser-tests.md) for setup and commands, and
[ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md) for test responsibilities.

### Target systems

The [manifest](../../src/SOCStash.Browser.Firefox/wwwroot/manifest.json) targets desktop Firefox.
[Field detection](../../openspec/specs/detected-pair-capture/spec.md) recognizes supported layouts in
Kibana Discover, Alerts, Timeline and Security Cases. The [Firefox workflows][fixtures] use synthetic data.
For an unfamiliar layout, [capture a selection](../tutorials/first-investigation.md#save-a-field).

[Query adapters](../../openspec/specs/query-adapters/spec.md) format KQL, Lucene and ES|QL literals locally.
SOCStash does not execute the query or check it against an index mapping.

[fixtures]: ../../tests/playwright/workflows/kibana-persistence.spec.ts

### Dependencies policy

- Runtime dependencies are kept to a minimum.
  Each new one needs an ADR or a reviewed entry in the [requirements](requirements.md).
- Pin major versions in project files.
