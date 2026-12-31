<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# TypeScript checks

Run `npm ci --ignore-scripts` after changing branches or dependency versions. From the repository root, run
`npm run check:types` for compiler diagnostics or `npm run lint` for the compiler and ESLint.
The lint command also runs in pre-commit and CI. Neither compiler pass emits JavaScript.
Both commands refresh the generated allowlist used by the browser scripts.

## Compiler boundaries

- [Firefox](../../src/SOCStash.Browser.Firefox/tsconfig.json) checks production adapters without
  Node globals. Keep browser API shapes in the adapter that owns them.
  Indexed reads in production use `noUncheckedIndexedAccess`. Handle missing entries explicitly or
  encode nonempty collections as tuples. The separate test pass permits direct fixture indexing
  because the tests often inspect known positions in controlled input.
- [Tests](../../tsconfig.tests.json) checks Vitest, Playwright, test helpers and runner configurations.
  It includes Node and Vite types and maps browser imports under `/js/` to their TypeScript sources.
  Prefer typed fixtures and small interfaces for mocks. Narrow unknown values at the boundary before use.
- Both projects enforce strict typing, explicit return paths, unused declarations and parameters,
  switch fallthrough checks and explicit overrides.

## Async callbacks

ESLint checks Firefox scripts for floating promises and promises passed to synchronous callbacks.
Return or await promises when the caller can observe completion. For events that ignore return values,
use a synchronous listener that schedules work with error handling. Use `void` only when intentionally
discarding a result and ensure rejections are handled, for example by the operation queue.

## Verify the checks

Temporarily put `Promise.resolve(1)` and `window.addEventListener("load", async () => {})`
in a Firefox script. Run `npm run lint` and expect both promise diagnostics. Separately, assign a string
to a number in a test and expect `npm run check:types` to fail. Remove the probes before committing.
Run `npm run test:unit` and relevant Playwright workflows to check runtime behavior.
