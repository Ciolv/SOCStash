<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Count existing Firefox workflow coverage

- [x] 1.1 Run the existing manual capture, detected capture, and IndexedDB transaction fixtures against a coverage-only
  build. Verify that Playwright passes and the report records hits in the original instrumentation and store sources.
- [x] 1.2 Merge the browser and Vitest coverage before SonarQube analysis without replacing the .NET XML input.
  Verify with overlapping hits and an untouched branch that the merged LCOV deduplicates hits and retains misses.
- [x] 1.3 Document the reproducible coverage command in the browser testing guide. Run it from a clean checkout and
  verify the scanner imports both formats, with no test or generated source paths in the measured file set.

## 2. Add regression tests for remaining production gaps

- [x] 2.1 Review the first measured capture run. Extend deterministic Firefox fixtures for remaining high-impact
  lifecycle and outcome cases under `CAP-02`, `CAP-03`, and `CAP-04`. Assert visible feedback, cleanup,
  or absence of a write as applicable, and confirm the corresponding uncovered counts decrease.
- [x] 2.2 Cover activation controls and background routing with Vitest where still unmeasured. Assert the requested
  messages, grant and denial outcomes, fallback labels, and reconciliation after permission changes under `CAP-01`.
- [x] 2.3 Cover remaining stash store error paths with controlled inputs. Verify rejected authorization causes no write,
  aborted transactions leave committed state unchanged, and failed runtime initialization permits a later retry.
- [x] 2.4 If still below target, use the new gap list to add focused tests to detection, stash dispatch, or the Blazor
  rename flow. Assert observable outcomes with Vitest, xUnit, or bUnit and verify that the relevant counts improve.

## 3. Verify overall coverage

- [x] 3.1 Run TypeScript format and lint checks, Vitest with coverage, the .NET suite including ArchUnitNET,
  and the regular Firefox workflows. Verify all pass and the ordinary build contains no coverage instrumentation.
- [ ] 3.2 Use SonarQube MCP to query overall `coverage` for a full analysis of the implementation revision. Sum the
  paginated coverable and uncovered line and condition counts outside `tests/`. Record the analyzed revision,
  baseline, and final counts. Confirm at least 80% without rounding up or broadening production exclusions.

## Verification evidence

- SonarQube Cloud baseline at `c0e1af5`: 65.2% overall, or 1,632 of 2,503 lines and conditions.
- A disposable SonarQube 26.12 instance measured the uncommitted implementation based on `371198c` at 86.8%.
  It counted 1,674 of 1,881 lines and 501 of 626 conditions. The scanner imported both LCOV and .NET XML.
  The file-level totals matched the project totals without any test or generated source files.
- The local result exceeded 80%, so task 2.4 did not require extra tests. The SonarQube Cloud check remains
  pending until the implementation has a full analysis on the hosted project.
