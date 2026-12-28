<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The [SonarQube workflow] imports Vitest LCOV and .NET coverage XML. It runs the Playwright Firefox workflows
after the scanner finishes, and those workflows do not produce coverage for the scan. [Vitest] includes all
production TypeScript scripts, so files not exercised by Vitest can appear as 0% even when Playwright
exercises them. See the [proposal](proposal.md) for scope.

The SonarQube MCP returned these measures for `Ciolv_SOCStash` on `main` (December 14, 2026, 09:21 UTC).
Summing file counts after filtering out paths starting with `tests/` reproduced the project totals.

| Metric     | Covered | Measurable | Coverage |
| ---------- | ------: | ---------: | -------: |
| Lines      |   1,316 |      1,877 |    70.1% |
| Conditions |     316 |        626 |    50.5% |
| Overall    |   1,632 |      2,503 |    65.2% |

With the same denominator, at least 371 more lines or conditions must be covered to reach 80%.
Recalculate from final counts if the denominator changes.

## Goals / Non-Goals

- Measure committed behavior through real entry points and use deterministic browser and persistence fixtures.
- Preserve the production denominator and the existing coverage inputs for both languages.
- Do not set per-file targets, require 80% in each individual metric, or change the SonarQube quality gate policy.

## Decisions

### Collect Firefox workflow coverage before analysis

Run a coverage-only instrumented build of the production TypeScript for the existing rendered Firefox capture
and stash transaction workflows. Use source maps to map results back to the original TypeScript, emit LCOV,
and merge it with Vitest LCOV by original file, line, and condition before normalizing paths and importing.
Verify that overlapping hits count once and untested conditions still appear in the report. Keep instrumented
output out of the shipped extension and keep the existing uninstrumented browser smoke check.

Reuse Firefox workflows for trusted input, focus, layout, and IndexedDB semantics rather than recreating
them under a DOM mock. Do not rely on Chromium-only Playwright coverage APIs for Firefox. Use Vitest for
message routing, localization fallback, and controlled browser API failure paths.

### Close gaps in order of impact

| Area                                              | Uncovered lines and conditions | Planned evidence                                                                         |
| ------------------------------------------------- | -----------------------------: | ---------------------------------------------------------------------------------------- |
| [Capture instrumentation]                         |                            493 | Current capture workflows, then uncovered lifecycle and result paths                     |
| [Activation scripts]                              |                            121 | Permission outcomes, localization fallback, startup and revocation                       |
| [Stash store]                                     |                             46 | Transaction commit and abort, denied dispatch, and recovery after initialization failure |
| [Detection], [Stash dispatch], and [Rename panel] |                             61 | Ambiguous candidates, dispatch results, rename failures                                  |

The activation subtotal covers controls, popup, sidebar, and background, the priority files in that group.
Use xUnit with controlled time for shared application outcomes or command dispatch, and bUnit for observable
Blazor behavior such as retained drafts and accessible feedback. Keep ArchUnitNET checks in place.

## Risks / Trade-offs

- Browser and Vitest instrumentation can assign different IDs to the same branches. Validate overlapping
  paths against original TypeScript and use a common instrumentation format for both producers if needed.
- A partial import can look like missing tests. Check scanner logs and sample positive hits in
  capture instrumentation, the stash store, and .NET before writing tests to close apparent gaps.
- Analyses of pull requests can report new-code coverage only. Use a full analysis of the implementation
  revision for acceptance, not the pull request quality gate or a local coverage percentage.

[SonarQube workflow]: ../../../../.github/workflows/build.yml
[Vitest]: ../../../../vitest.config.mts
[Capture instrumentation]: ../../../../src/SOCStash.Browser.Firefox/scripts/activation/instrumentation.ts
[Activation scripts]: ../../../../src/SOCStash.Browser.Firefox/scripts/activation/
[Stash store]: ../../../../src/SOCStash.Browser.Firefox/scripts/stashes/store.ts
[Detection]: ../../../../src/SOCStash.Browser.Firefox/scripts/capture/detection.ts
[Stash dispatch]: ../../../../src/SOCStash.Browser.Firefox/Stashes/StashDispatch.cs
[Rename panel]: ../../../../src/SOCStash.Browser.Firefox/Stashes/StashPanel.Rename.cs
