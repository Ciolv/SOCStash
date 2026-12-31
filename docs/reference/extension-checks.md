<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox extension checks

After `npm ci --ignore-scripts`, run the extension checks from the repository root with

```shell
npm run test:unit -- tests/vitest/contracts/extension
```

The [code map](code-map.md) lists the owners of the Firefox adapters.

## Manifest and resources

The [manifest tests](../../tests/vitest/contracts/extension-manifest.test.ts) compare the required and optional
permissions, optional HTTP and HTTPS host access and extension page CSP with the reviewed policy.
Adding a top-level key, including static content scripts or exposed resources, triggers a review.
Check the relevant [activation requirements](requirements.md) before updating the policy.
Host access stays optional and a runtime grant alone cannot activate a page.

The tests check the background page, popup and sidebar paths, their module entry points, manifest message keys,
icons and local HTML resource references. References under `js/` resolve to TypeScript inputs so stale output
cannot hide a removed file. Blazor supplies `_framework/blazor.webassembly.js` at build time.
This is a project policy check. Firefox still validates the full manifest and final package.
The tests do not resolve CSS URLs or SVG fragment identifiers.

## Module boundaries

The [module tests](../../tests/vitest/contracts/extension-modules.test.ts) parse JavaScript after TypeScript
removes types. Static imports, re-exports and literal dynamic imports participate in cycle detection.
Diagnostics show the dependency path. Keep type contracts in type-only imports.

- Shared scripts at the root cannot depend on feature folders. Preferences composes the settings adapters.
- Activation background and sidebar compose the adapters they host. Entry points cannot be imported.
  Injected scripts must stay standalone. The coordinator lists them in injection order.
- Capture reads stash groups and storage. Stashes use activation helpers and template storage.
  Templates can reuse sidebar actions. See `boundaries` for the allowed cross-feature targets.
- Keep storage independent of sidebar bindings. For example, `templates/library-store.ts` serves both the
  template library and stash adapters. `stashes/group-follow.ts` combines group and language settings.

Keep imports relative with a `.js` suffix. The store loads the packaged .NET runtime by extension URL.
Other computed imports fail the check. The generated allowlist validator is treated as a leaf.
When a new dependency is necessary, review its direction and add a failing example for a prohibited alternative.

Run [Firefox tests](../how-to-guides/run-browser-tests.md) for runtime grants, injection and sidebar workflows.
