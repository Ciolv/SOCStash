<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Tech Stack

Versions and components used in SOCStash.
For the reasoning behind these choices, see [Architecture](../explanation/architecture.md) and the
[architecture decision records](../../adr/README.md).

### Runtime and language

| Component | Version | Notes                    |
| --------- | ------- | ------------------------ |
| .NET SDK  | 11.x    | Build and test toolchain |
| C#        | 15      |                          |

### Client

| Component                       | Version                    | Notes                                |
| ------------------------------- | -------------------------- | ------------------------------------ |
| Blazor WebAssembly (standalone) | (tbd.)                     | UI rendered in the extension sidebar |
| Browser extension platform      | Manifest V3                | Native `browser.*` API with Promises |
| Browser                         | Firefox (min version tbd.) | Manifest V3                          |
| UI styling                      | Hand-written CSS           | No component library                 |

### State and storage

| Component          | Version                           | Notes                                                      |
| ------------------ | --------------------------------- | ---------------------------------------------------------- |
| State management   | In-memory state container service | Non-authoritative view state, in-process                   |
| Persistence        | IndexedDB                         | Stashes, active-stash pointer, query templates, statistics |
| Extension settings | `storage.local`                   | User settings only                                         |

The active-stash pointer is stored in the same IndexedDB database as the stashes, so operations
that change both can commit them in one transaction. See
[ADR 0003](../../adr/0003-store-active-stash-with-stashes.md).

### Testing

| Component   | Version | Notes                             |
| ----------- | ------- | --------------------------------- |
| xUnit v3    | (tbd.)  | Unit and application tests        |
| bUnit       | (tbd.)  | Blazor component tests            |
| Playwright  | (tbd.)  | Browser workflow tests            |
| ArchUnitNET | (tbd.)  | Architecture dependency tests     |

Local packaged-extension tests use a dedicated persistent Firefox profile with SOCStash
preinstalled. CI does not depend on the local profile. See
[ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md) for Playwright's role and
the native checks that remain to be validated.

### Target systems

| System           | Version | Query language |
| ---------------- | ------- | -------------- |
| Elastic / Kibana | (tbd.)  | KQL            |

### Dependencies policy

- Runtime dependencies are kept to a minimum.
  Each new one needs an ADR or a reviewed entry in the [requirements](requirements.md).
- Pin major versions in project files.
