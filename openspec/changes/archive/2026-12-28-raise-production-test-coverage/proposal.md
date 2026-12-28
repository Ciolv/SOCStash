<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The [SonarQube Cloud dashboard] reports 65.2% overall coverage on `main` in the December 14, 2026 analysis.
The same baseline applies outside `tests/`. Firefox capture instrumentation accounts for over half of the
uncovered lines and conditions combined, even though browser workflows already exercise several capture paths.

## What Changes

- Raise aggregate SonarQube `coverage` for analyzed source outside `tests/` to at least 80% by recording coverage
  for existing behavior and adding regression tests for meaningful gaps.
- Prioritize capture instrumentation, activation and authorization, and stash persistence. Use Blazor and Core
  tests for remaining uncovered behavior where the gap warrants it.
- Keep `tests/` out of the findings and measured source scope. Tests may be added or extended under `tests/`.
  Do not remove production files from the measurement to meet the target.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change improves verification and coverage reporting without changing product requirements.

## Impact

The [requirement coverage index] and existing specs record delivered slices of `CAP-01` through `CAP-04`,
`BIND-01`, `BIND-02`, `STASH-01`, `STASH-02`, `STASH-03`, and `STASH-06`. Existing Firefox workflows verify
selection and detected capture, IndexedDB transactions, and stash naming. The proposed work adds measured
evidence for delivered behavior, not support for unimplemented clauses or a change to requirement statuses.

The change affects test suites and coverage tooling for TypeScript, Blazor, and .NET. It does not change public
APIs, browser permissions, or persisted data. No new runtime dependency is planned.

[SonarQube Cloud dashboard]: https://sonarcloud.io/dashboard?id=Ciolv_SOCStash
[requirement coverage index]: ../../../../docs/reference/requirement-coverage.md
