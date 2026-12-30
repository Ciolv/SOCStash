<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Run architecture and mutation tests

### Check dependency boundaries with ArchUnitNET

From the repository root, run the architecture tests on their own:

```shell
dotnet test --project tests/SOCStash.Architecture.Tests/SOCStash.Architecture.Tests.csproj
```

They also run with `dotnet test --solution SOCStash.slnx`. Use the default Debug configuration
when investigating a dependency failure.

The [architecture test project](../../tests/SOCStash.Architecture.Tests/) loads the Core,
Browser.Common and Firefox assemblies. Each rule checks that both sets of types are populated.
Core must stay independent of the UI, browser hosts and interop. Shared controls may use Blazor
without depending directly on Firefox, WebAssembly hosting or JavaScript interop.
Slice rules enforce the [Core dependency order](../explanation/architecture.md#project-boundaries).
Assembly reference checks also catch new SOCStash host and ASP.NET Core dependencies outside
the assemblies loaded into ArchUnitNET.
See [Core boundary checks](../reference/core-checks.md) for banned host APIs, transaction ownership and local time.

ArchUnitNET checks dependencies in compiled .NET assemblies and does not inspect TypeScript
adapters or their JavaScript output. A passing test does not rule out an unused project or
package reference declared in MSBuild.

#### Add rules for new slices

Add the top-level Core namespace to `SliceOrder` in
[DependencyTests.cs](../../tests/SOCStash.Architecture.Tests/DependencyTests.cs) in the same change.
List callers before the slices they use. For example, Workspace can call Templates because it appears first.
The tests generate a forbidden dependency for every reverse pair. Nested namespaces
inherit their slice's rules. A Core type outside the listed slices fails the coverage check.

Add specific rules for any narrower boundary. For example, only `LanguageRegistry` may reference
`Languages.Elastic` from outside the provider. Keep its implementation types internal so browser hosts
use the registry. Use `Forbid` to check that both sides of a dependency rule select types.

### Find gaps in Core tests with Stryker.NET

From the repository root, restore the pinned local tool and run it from the Core test project:

```shell
dotnet tool restore
cd tests/SOCStash.Core.Tests
dotnet stryker
```

The [Stryker configuration](../../tests/SOCStash.Core.Tests/stryker-config.json) uses the
existing xUnit v3 tests on Microsoft Testing Platform. It mutates `SOCStash.Core` only; the
report does not measure Blazor components or Firefox integration, including TypeScript adapters.

Open the HTML report under `tests/SOCStash.Core.Tests/StrykerOutput/`. Git ignores this
directory. A **surviving mutant** is a change that the tests did not catch; **No coverage**
means no test exercised that change. Review surviving mutants for missing assertions, keeping
in mind that some changes do not affect observable behavior.

The mutation score is informational: `break: 0` sets no minimum score that would fail the
run. If Stryker finds no mutations, it writes a report without a score. Run mutation testing
on demand rather than as a pre-commit check.
