<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Run browser tests and package the Firefox extension

## Run the Firefox workflows

From the repository root, with the [build prerequisites](../tutorials/build-and-run.md) installed, run

```shell
npm ci
npx playwright install firefox
npm run test:browser
```

Playwright starts the Blazor host at `http://127.0.0.1:5255` and exercises the sidebar and browser adapters
with test data. CI runs this suite without an installed extension or a persistent profile.

## Check group defaults

Run `npm run test:browser -- group-default-template.spec.ts settings-errors.spec.ts outcomes.spec.ts`.
The [group workflow](../../tests/playwright/workflows/group-default-template.spec.ts) exercises the rendered
sidebar, URL editing sessions and background stash dispatcher. It simulates extension storage, port transport
and the current tab. The creation test closes the sidebar before dispatching the command.
Use the [Firefox integration checks](check-firefox-integration.md) for native extension permissions and lifecycle.

## Check shared sidebar controls

After installing the prerequisites above, run these checks when changing menus, field summaries or confirmations.

```shell
dotnet test --solution SOCStash.slnx
npm run test:browser -- sub-stashes.spec.ts evidence-dialogs.spec.ts parent-section.spec.ts
npm run test:browser -- pair-editing.spec.ts pair-removal.spec.ts notebook.spec.ts stash-resume.spec.ts
```

- **Ownership.** [ArchUnitNET](../../tests/SOCStash.Architecture.Tests/DependencyTests.cs) checks compiled
  references to Common controls. When extracting a component, follow the new caller through to the shared control
  and update the dependency examples. A reference alone cannot prove every branch renders that control.
- **Confirmation behaviour.** [bUnit](../../tests/SOCStash.Sidebar.Tests/DeleteConfirmationTests.cs) checks
  the target description, initial focus on Cancel and Escape handling while idle and busy.
- **Markup.** [Razor compiler checks](../reference/razor-checks.md) in the architecture suite flag inline
  styling, duplicated wrappers, missing labels and untranslated text. All stash confirmation groups use
  `DeleteActions`, including referenced fields, duplicate edits and stash deletion.
- **Rendered controls.** [Menu tests](../../tests/playwright/workflows/sub-stashes.spec.ts) compare visible
  action typography, spacing, icon size and danger colours with the stash menu. They exercise keyboard navigation
  after resizing in both themes. [Dialog tests](../../tests/playwright/workflows/evidence-dialogs.spec.ts)
  check that moving fields resembles Cancel, that deletion stays distinct and that Tab reaches each action.
  For a new caller, add its trigger to the comparison and inspect the open state alongside the reference.

## Identify the failing CI job

The [Build and test workflow](../../.github/workflows/build.yml) starts three independent jobs on pushes to
`main` and pull requests. After `npm ci`, choose the checks that match the failing job.

- **Repository quality checks** runs `npm run check:setup` and then `npm run check:all` with OpenSpec installed.
  Use the [quality checks reference](../reference/quality-checks.md) to rerun the failing suite in isolation.
- **Firefox workflows** runs the full suite with traces retained on failure.
- **Build and analyze** collects [combined coverage](#collect-firefox-workflow-coverage), runs
  `dotnet build --no-incremental` and checks architecture before collecting XML coverage for Core and Sidebar.
  Run architecture tests without coverage so ArchUnitNET sees only the types in the original assemblies.
  The coverage tool adds a tracker type that fails the Core slice check.
  Run `dotnet test --solution SOCStash.slnx --no-build` to reproduce those tests without collecting coverage.
  SonarQube analysis runs only on main pushes and same-repository pull requests with `SONAR_TOKEN` available.

Both Firefox runs use the same local port. Run them sequentially when sharing a machine.

## Diagnose a workflow failure

On failure, download the `browser-smoke-failures` artifact from the GitHub Actions run within seven days.
Look for `error-context.md` and `trace.zip` in the failing test's directory.
[Inspect the trace](trace-a-sidebar-test.md) locally with
`npx playwright show-trace path/to/trace.zip`.

To reproduce the CI run locally with a single worker, run
`npm run test:browser -- --workers=1 --trace retain-on-failure`. Results are under `.playwright/results/workflows/`.
Sidebar workflows wait up to 15 seconds for Blazor to enable **Add site** after navigation.
Tests that need stash data also wait up to 15 seconds for the active stash to appear.
Multi-view stash tests allow 60 seconds overall. Subsequent assertions keep their usual timeout.

## Collect Firefox workflow coverage

After installing the dependencies and Playwright Firefox as above, run

```shell
npm run test:coverage:all
```

This command runs Vitest and the rendered Firefox capture and IndexedDB workflows. It writes
combined TypeScript coverage to `coverage/lcov.info`, which the analysis step imports into SonarQube alongside
the .NET coverage reports. The instrumented scripts live under `.playwright/coverage-scripts/`
and are never packaged. Use `npm run test:coverage` for Vitest-only coverage.

## Build a Firefox package

Use a dedicated Firefox 153.8.0 or newer test profile with synthetic data.
After [installing dependencies](../tutorials/build-and-run.md), run these commands from the repository root.

```shell
npm run build:firefox:scripts
dotnet publish src/SOCStash.Browser.Firefox -c Release -o .playwright/activation-publish
```

To try the build without signing, open `about:debugging#/runtime/this-firefox` in the test profile.
Choose **Load Temporary Add-on** and select `.playwright/activation-publish/wwwroot/manifest.json`.
Use the published folder so Firefox can find the compiled application. Reload the add-on after rebuilding.
Firefox removes the temporary installation on restart. Try [capturing a field](../tutorials/first-investigation.md)
or [check Firefox integration](check-firefox-integration.md). The toolbar popup should identify your test site.

![Toolbar popup shows the current site and an Enable on this site button](../images/user/activation.png)

To create an unsigned archive, start with a fresh output path and run the following in a POSIX shell with `zip`.

```shell
(cd .playwright/activation-publish/wwwroot && zip -qr ../../socstash.xpi . -x '*.br' '*.gz')
```

The archive is `.playwright/socstash.xpi`. A regular Firefox installation requires a signed package for permanent use.

## Reopen a Firefox profile with SOCStash installed

Use a signed package accepted by the Playwright Firefox build.

1. Run `npm run test:firefox:profile` from the repository root. This opens a headed browser with
   the dedicated, Git-ignored profile at `.playwright/firefox-profile/`.
2. In that window, open `about:addons`. Choose **Install Add-on From File** from the gear
   menu, select the `.xpi`, and confirm the installation. Use a permanent installation so it
   survives a restart. Close the Firefox window when finished.
3. Run `npm run test:firefox:extension`. Playwright reopens the same profile and checks that
   Firefox records SOCStash as enabled.

Use the dedicated profile for this check. Playwright does not install the package or bypass
Firefox's signing requirements. This smoke check does not exercise permissions, injection, or
the native sidebar. See [ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md)
for the division between browser workflow tests and Firefox binding checks.
