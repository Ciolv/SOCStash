<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The three independent jobs use Linux and Windows runners. The quality job also installs isolated CSS
and duplication tools. Contributors run the same quality checks locally.

## Goals and non-goals

Control which tools CI installs and runs while preserving the existing job boundaries, tests and reports.
The Firefox package and analyst workflows remain unchanged.

## Decisions

- Pin OpenSpec in the development dependencies so the root lockfile also records transitive packages.
  Install locked dependencies with lifecycle scripts disabled, including both isolated tool directories.
- Invoke the installed Playwright CLI directly with Node to install Firefox. A missing CLI should fail the step
  without asking npm to resolve a replacement.
- Share Git selection between the merge base and tracked-file checks. Use known system locations or
  an explicit absolute path supplied by the runner or contributor. Keep arguments separate from the
  executable and reject an invalid override without falling back to the npm search path.
- Collect Node test coverage for the quality scripts separately from Firefox instrumentation. Combine their
  LCOV records before the existing Windows path normalization and SonarQube import.
- Keep C# files on LF when checking out on Windows so the formatter sees the endings required by EditorConfig.

## Risks and trade-offs

- A future dependency might require install scripts. Check the affected tool explicitly after upgrades.
- Nonstandard Git installations need a documented override. Test missing and relative paths as well as a
  search path containing a different executable.
