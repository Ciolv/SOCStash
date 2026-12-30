<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Core boundary checks

[ADR 0001](../../adr/0001-hexagonal-architecture-and-vertical-slices.md) assigns time, storage and browser
integration to hosts. Run these checks from the repository root with the pinned SDK.

```shell
dotnet restore SOCStash.slnx
dotnet build src/SOCStash.Core --no-restore
dotnet test --solution SOCStash.slnx --no-restore
dotnet format SOCStash.slnx --verify-no-changes --no-restore
```

## Build diagnostics

The build-only Microsoft.CodeAnalysis.BannedApiAnalyzers package checks Core against
[BannedSymbols.txt](../../src/SOCStash.Core/BannedSymbols.txt). An RS0030 diagnostic fails the build because
warnings are errors. Core cannot read the system clock directly, reach for the process environment or use
the listed file, HTTP and JavaScript APIs. The list checks named symbols, so extend it when adding new host adapters.

Supply a `TimeProvider` to an operation that needs a clock. For one snapshot, pass an explicit `DateTimeOffset`.
[Notes](../../src/SOCStash.Core/Stashes/Notebook.cs) and analysis templates use the same local instant for
every placeholder in a single resolution. [NotebookPanelTests](../../tests/SOCStash.Sidebar.Tests/NotebookPanelTests.cs)
fix the host time and offset so the local day differs from the UTC day.

## Architecture diagnostics

[DependencyTests](../../tests/SOCStash.Architecture.Tests/DependencyTests.cs) reserve each project namespace
for its assembly. Only the Firefox `StashDispatch` adapter may call the workspace transaction from browser code.
Inside Core, the transaction alone coordinates the internal insight recorder. This keeps command processing and
usage recording together across background and sidebar calls. See the [architecture guide][architecture] for the
slice order and [architecture tests][checks] for focused commands.

[architecture]: ../explanation/architecture.md#project-boundaries
[checks]: ../how-to-guides/run-architecture-and-mutation-tests.md
