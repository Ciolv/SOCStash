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

The [architecture test project](../../tests/SOCStash.Architecture.Tests/) includes a smoke
test that loads the Core and Firefox assemblies, plus rules that prevent Core from depending
on the Firefox host or on the covered Blazor and JavaScript interop assemblies. The reverse
dependency, from the Firefox host to Core, is allowed.

ArchUnitNET checks dependencies in compiled .NET assemblies and does not inspect TypeScript
adapters or their JavaScript output. A passing test does not rule out an unused project or
package reference declared in MSBuild.

#### Add rules for new slices

Every new feature slice must include slice-specific ArchUnitNET tests in the same change.
Add them to `SOCStash.Architecture.Tests` and use the slice's namespaces or types to check
its intended dependency boundaries. For example, test that the slice can use another
slice's public entry points without depending on its implementation types, where that is
the agreed boundary.

Check that the rule selects the types it is meant to inspect so a namespace change cannot
silently bypass it. The existing Core-to-host rules and assembly-loading smoke test do not
replace these slice-specific tests.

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
