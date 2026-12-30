<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox interop and message checks

Run these checks at the checkout root after installing the [development tools](../tutorials/build-and-run.md).

```sh
npm run test:unit -- tests/vitest/contracts --silent false
dotnet test --project tests/SOCStash.Sidebar.Tests
```

Both run in the normal unit suites. Neither requires a live tab or a packaged extension.

## Changing a binding

[Interop tests](../../tests/vitest/contracts/interop.test.ts) resolve the TypeScript exports behind each
`./js/` import, including re-exports. They check callable names and argument counts against required, optional,
default and rest parameters. For example, a no-argument call from Razor requires a corresponding export that
accepts zero arguments. The reverse check looks for public `[JSInvokable]` callbacks and separates static
assembly calls from instance calls.

- Keep import paths and method names literal. For a child receiving a module, register the importing panel in
  `owners`. Keep one module per owner, with the separate template editor binding for `_editor`.
- Model a forwarding wrapper at the sites supplying literal names. Update `checkImports` and `forwards`
  together, including arguments inserted by the wrapper. Add a failing example for a missing or renamed binding.
- The resume observer's `dispose` belongs to the returned object. Sidebar `resolveBlur` is checked at its callers.

Discovery follows the current C# and Razor call syntax and uses the TypeScript compiler for the adapter graph.
The lightweight C# argument scanner handles nested calls and quoted strings. It does not interpret arbitrary C#,
generated bindings or expanded arrays. Instance callback lookup is by exposed name across the host. Exercise
receiver identity, serialized shapes, lifetimes and authorization in the Firefox workflows.

## Changing a message

[Sidebar tests](../../tests/SOCStash.Sidebar.Tests/LocalizationContractTests.cs) read the manifest, every locale
catalog and the compiled panel key lists. Add the key to English, preserve its placeholders in each translation and
load it in every panel that renders the control. Register new consumers in `PanelsLoadTheirMessageKeys`.
The query review never renders the outcome-only label in the shared template import review.

[Message tests](../../tests/vitest/contracts/messages.test.ts) check literal formatter arguments, script lookups
and the popup label list. A missing key or incorrect argument count fails the suite. A key without a matching
source token produces a warning. Review dynamic lookups and manifest usage before removing it. A token match
can also be incidental, so this advisory check cannot prove that a message is used.
