<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Tech Stack

Versions and components used in SOCStash.
For the reasoning behind these choices, see [Architecture](../explanation/architecture.md) and the
[architecture decision records](../../adr/README.md).

### Runtime and language

| Component  | Version | Notes                                            |
| ---------- | ------- | ------------------------------------------------ |
| .NET SDK   | 11.x    | Build and test toolchain                         |
| C#         | 15      |                                                  |
| TypeScript | (tbd.)  | Browser and DOM adapters; compiled to JavaScript |

### Client

| Component                       | Version          | Notes                                |
| ------------------------------- | ---------------- | ------------------------------------ |
| Blazor WebAssembly (standalone) | (tbd.)           | UI rendered in the extension sidebar |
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
| Extension settings | `storage.local`                   | Settings, outcomes, query library and statistics pointers  |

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
| xUnit v3    | (tbd.)  | Unit and application tests        |
| bUnit       | (tbd.)  | Blazor component tests            |
| Vitest      | 5.1.2   | TypeScript adapter unit tests     |
| Playwright  | 1.65.2  | Browser workflow tests            |
| ArchUnitNET | 0.13.5  | Architecture dependency tests     |
| Stryker.NET | 5.2.0   | On-demand Core mutation testing   |

See [Run architecture and mutation tests](../how-to-guides/run-architecture-and-mutation-tests.md)
for commands and how to interpret the results.

Local packaged-extension tests use a dedicated persistent Firefox profile with SOCStash
preinstalled. CI does not depend on the local profile.
See [Run browser tests](../how-to-guides/run-browser-tests.md) for setup and commands, and
[ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md) for test responsibilities.

### Target systems

| System           | Capture views              | Template output     |
| ---------------- | -------------------------- | ------------------- |
| Elastic / Kibana | Discover, Alerts, Timeline | KQL, Lucene, ES\|QL |

See [verification scope](requirement-coverage.md#query-output-adapters) for the layouts and test evidence.
Template formatting works locally and does not require an Elastic connection.

### Dependencies policy

- Runtime dependencies are kept to a minimum.
  Each new one needs an ADR or a reviewed entry in the [requirements](requirements.md).
- Pin major versions in project files.
