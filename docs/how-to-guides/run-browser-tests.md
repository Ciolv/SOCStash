<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Run browser tests and package the Firefox extension

## Run the Firefox workflows

From the repository root, with the [build prerequisites](../tutorials/build-and-run.md) installed, run

```shell
npm ci --ignore-scripts
npm run playwright -- install firefox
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
`main` and pull requests. After `npm ci --ignore-scripts`, choose the checks that match the failing job.
CI invokes the same local CLI as `npm run playwright` directly with `node node_modules/@playwright/test/cli.js`.
On Ubuntu it adds `--with-deps` to install Firefox system libraries.

- **Repository quality checks** runs `npm run check:setup` and then `npm run check:all` with the local OpenSpec CLI.
  Use the [quality checks reference](../reference/quality-checks.md) to rerun the failing suite in isolation.
- **Firefox workflows** runs [the packaged extension check](#test-the-current-package) and then the full
  fixture suite. After Firefox is installed, a package failure still allows the fixture suite to run.
  Both steps must pass. The signed restart check stays local.
- **Build and analyze** collects [combined coverage](#collect-firefox-workflow-coverage), runs
  `dotnet build --no-incremental` and checks architecture before collecting XML coverage for Core, Sidebar and Package.
  Run architecture tests without coverage so ArchUnitNET sees only the types in the original assemblies.
  The coverage tool adds a tracker type that fails the Core slice check.
  Run `dotnet test --solution SOCStash.slnx --no-build` to reproduce those tests without collecting coverage.
  SonarQube analysis runs only on main pushes and same-repository pull requests with `SONAR_TOKEN` available.

Run the fixture suite and instrumented coverage sequentially on one machine because they share port 5255.

## Diagnose a workflow failure

For a package failure, inspect **Test the packaged Firefox extension** in the job log and rerun
`npm run test:firefox:extension` locally. For a fixture failure, download the `browser-smoke-failures`
artifact from the GitHub Actions run within seven days.
Look for `error-context.md` and `trace.zip` in the failing test's directory.
[Inspect the trace](trace-a-sidebar-test.md) locally with
`npm run playwright -- show-trace path/to/trace.zip`.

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

This command runs Vitest, [selected Firefox workflows](../../tests/coverage-tools/pw.ts) and Node quality script tests.
The Firefox selection covers capture and persistence, editing and organizing fields, site access, preferences,
query templates, bookmarks and reports. The full Firefox suite still runs separately against the normal build.

The [fixture](../../tests/playwright/workflows/coverage-fixture.ts) collects counters from the current document
in each open page, including sidebars and their background adapters. A closed or replaced document no longer
contributes hits. Each passing workflow must report production coverage.

The merge combines the extension's TypeScript coverage and the quality scripts' JavaScript coverage in
`coverage/lcov.info`. SonarQube imports this file alongside the .NET coverage reports.
The instrumented scripts live under `.playwright/coverage-scripts/`
and are never packaged. Use `npm run test:coverage` for Vitest-only coverage.

## Build a Firefox package

Use Node.js 24 LTS and the .NET SDK specified in [global.json](../../global.json).
Run `npm ci --ignore-scripts` once from the repository root and again after dependency changes. Then run

```shell
npm run package:firefox
```

The command compiles the browser scripts, publishes the Release build and stages the extension.
It writes a versioned unsigned ZIP and a matching `.zip.sha256` file next to the `staging/` directory.
The version comes from the source manifest. For version 0.1.0, look under `artifacts/packages/firefox/`.

| Command                                   | Directory      | Archive                  |
| ----------------------------------------- | -------------- | ------------------------ |
| `npm run package:firefox`                 | `development/` | `socstash-dev-0.1.0.zip` |
| `npm run package:firefox -- --production` | `production/`  | `socstash-0.1.0.zip`     |

The default **SOCStash Development** package uses `socstash-dev@ciolv` so Firefox keeps its data
separate from **SOCStash** (`socstash@ciolv`). Use the production option only to check that identity.
Both variants remain unsigned. Permanent installation in standard Firefox requires a Mozilla-signed XPI.

To verify a copy on Linux, put its checksum beside it and run `sha256sum --check socstash-dev-0.1.0.zip.sha256`
in that directory, adjusting the filename for the version and variant. Rebuild to refresh staging.
Keep personal files outside the generated directories. If packaging fails, disregard any previous ZIP.

## Load the development build temporarily

Use a dedicated Firefox 153.8.0 or later test profile and synthetic data.
Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select
`artifacts/packages/firefox/development/staging/manifest.json`. To test the archive itself, select the
development ZIP instead. Reload the temporary add-on after rebuilding. Firefox removes it on restart.
Try [capturing a field](../tutorials/first-investigation.md) or
[check Firefox integration](check-firefox-integration.md). The toolbar popup should identify your test site.

![Toolbar popup shows the current site and an Enable on this site button](../images/user/activation.png)

## Test the current package

After `npm ci --ignore-scripts`, run

```shell
npm run playwright -- install firefox
npm run test:firefox:extension
```

Locally and in CI, this check builds the development ZIP with the same packaging command and installs it temporarily
through WebDriver BiDi in a fresh Firefox profile. It opens the packaged sidebar page in a tab, creates a
stash and verifies that the active stash survives a reload.
On your own machine, run it only with trusted source. The test enables privileged remote access for its Firefox process
with `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1` to navigate to the extension URL. Keep that setting local
to the test process.
Check native permission prompts and toolbar interactions with the [Firefox guide](check-firefox-integration.md).

## Reopen a Firefox profile with SOCStash installed

For this optional restart check, use a Mozilla-signed XPI with ID `socstash-dev@ciolv` or `socstash@ciolv`
accepted by the Playwright Firefox build.

1. Run `npm run test:firefox:profile` from the repository root. This opens a headed browser with
   the dedicated, Git-ignored profile at `.playwright/firefox-profile/`.
2. In that window, open `about:addons`. Choose **Install Add-on From File** from the gear
   menu, select the `.xpi`, and confirm the installation. Use a permanent installation so it
   survives a restart. Close the Firefox window when finished.
3. Run `npm run test:firefox:restart`. Playwright reopens the same profile and checks that
   Firefox records SOCStash as enabled.

Use the dedicated profile for this check. Playwright does not install the package or bypass
Firefox's signing requirements. This smoke check does not exercise permissions, injection, or
the native sidebar. See [ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md)
for the division between browser workflow tests and Firefox binding checks.
