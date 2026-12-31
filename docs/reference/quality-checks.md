<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Repository quality checks

Use a full Git checkout with the SDK from [global.json](../../global.json), Node 24 and npm.
Run these commands at the repository root. Repeat setup after changing lockfiles.

```shell
npm ci --ignore-scripts
npm run check:setup
npm run check:all
```

The root lockfile pins OpenSpec and Playwright. Setup installs the isolated CSS and duplication tools.
Both installation steps skip package lifecycle scripts. The quality job runs independently
of SonarQube. It stops on the first failure. The [Firefox workflows job](../how-to-guides/run-browser-tests.md)
runs the packaged extension check and fixture suite separately from the quality job.
Use the [native integration guide](../how-to-guides/check-firefox-integration.md) for manual checks.

The Node quality checks use Git from `/usr/bin`, `/usr/local/bin`, `/opt/homebrew/bin` or
`C:\Program Files\Git\cmd`. For another installation, set `SOCSTASH_GIT` to the absolute path of a
trusted Git executable. Include the drive letter on Windows.

## GitHub Actions permissions

In **Settings → Actions → General**, allow actions created by GitHub and require full commit SHA pins.
The [workflow](../../.github/workflows/build.yml) uses only GitHub-owned actions. It needs no additional
Marketplace permissions. Restricting actions to the repository owner blocks the workflow before any jobs start.

## Commands

| npm run              | Scope                                                                                |
| -------------------- | ------------------------------------------------------------------------------------ |
| `check:git`          | Git executable selection tests                                                       |
| `check:static`       | Prettier, TypeScript lint, CSS, duplication and .NET formatting                      |
| `check:architecture` | Architecture project including Razor rules                                           |
| `check:contracts`    | Vitest contracts and .NET Sidebar tests                                              |
| `check:docs`         | Documentation checker self-tests and repository validation including strict OpenSpec |
| `check:css`          | CSS conventions and rule tests                                                       |
| `check:duplication`  | Clone detection regression tests and production scan                                 |
| `check:all`          | Static and documentation checks plus complete Vitest and .NET suites                 |

The full suites already cover architecture and contracts. In checkouts predating the CSS, documentation or
Vitest contract suites the runner prints which optional suite is missing. Strict OpenSpec validation and Sidebar
tests still run. If a suite exists in HEAD or the merge base, removing its entry point fails the check.

### Companion guides

Use the guide that matches the failing check.

- [TypeScript checks](typescript-checks.md) cover compiler diagnostics and lint rules.
- [Core checks](core-checks.md) cover host dependencies, transaction ownership and time.
- [Interop checks](interop-checks.md) cover C# and TypeScript bindings and localized messages.
- [Extension checks](extension-checks.md) cover permissions, packaged resources and module boundaries.
- [Razor checks](razor-checks.md) cover shared controls, accessible labels and translated text.
- [CSS checks](css-checks.md) cover stylesheet rules and shared colour tokens.
- [Documentation checks](documentation-checks.md) cover links, requirement references and screenshot licensing.

## Production duplication

The [scanner](../../tools/duplication/check.mjs) uses pinned jscpd with comment skipping. It checks C#, Razor,
TypeScript and CSS below `src`. Build output, dependency and generated directories, `.g.cs` and `.generated.cs`
files are excluded. Tests and tooling live outside the scan. Pre-commit runs the scan on relevant changes.

A match needs at least eight lines and 50 tokens. The report lists existing matches as well as new ones.
Only new clone fingerprints fail the comparison. Deleting unrelated duplication cannot offset a new match.
A moved block or another copy of an existing fingerprint can remain indistinguishable from that earlier match.
Changes to an existing duplicate can also create a fresh fingerprint. Review both locations before extracting a
shared function or component. For an unavoidable exception, propose the narrowest exclusion in the scanner,
explain why the copies must differ and add a regression case for the surrounding scope.

The baseline comes from the merge base of HEAD and `origin/main`. Fetch main before checking. CI uses the PR
base commit or the previous main tip. A missing ref, missing common history or empty scan fails the check.
For another upstream, set `SOCSTASH_BASE` to a local ref or commit. To check uncommitted changes alone,
run `SOCSTASH_BASE=HEAD npm run check:duplication` in a POSIX shell.
