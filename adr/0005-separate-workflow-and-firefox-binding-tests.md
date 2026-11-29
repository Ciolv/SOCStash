<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0005: Separate browser workflow tests from Firefox binding tests

**Status:** Accepted for test responsibilities and local Firefox profile testing; exact coverage
of native Firefox behavior remains to be verified.

### Context

The shared application, rendered UI, and actual Firefox binding fail in different ways.
A fixture can reproduce a keyboard interaction or sidebar layout without proving that Firefox
loaded the extension, enforced a host permission, or restarted the background context.

### Decision

- Use **xUnit** for shared application rules and use cases with controlled time and test adapters.
- Use **bUnit** for Blazor component behavior.
- Use **Playwright** for browser-rendered workflows on deterministic fixtures. These tests
  do not need a preconfigured Firefox profile and can run in CI.
- On development machines, use upstream Playwright to launch a dedicated persistent Firefox
  profile with the packaged SOCStash extension already installed. Playwright reopens the
  profile; it does not install the extension. Do not use a personal browser profile or make
  CI depend on this local setup.
- Use **ArchUnitNET** to enforce inward dependencies.
- Verify native permissions, exact-match injection, sidebar lifecycle, clipboard behavior, and
  background recovery with the packaged extension in Firefox.

### Alternatives and consequences

Relying on component and fixture tests alone would leave the bindings untested. Playwright's
[extension-loading guide](https://playwright.dev/dotnet/docs/chrome-extensions) documents
Chromium, not a Firefox install API. A [third-party persistent-profile example][profile-example]
shows how Firefox can reopen a profile with an extension already installed; adopting its fork
is not part of this decision.

Validate that the pinned Playwright Firefox build reopens the dedicated profile with the current
extension build. Then identify which native interactions Playwright can exercise. A successful
launch is not proof that permission prompts or browser-owned sidebar controls can be automated.
Use manual Firefox checks or separate tooling for what Playwright cannot drive. A Chromium
extension test is not a substitute for those checks.

[profile-example]: https://github.com/oss-invisible/playwright/wiki/does-playwright-support-firefox-extensions#the-route-that-does-work-a-persistent-profile
