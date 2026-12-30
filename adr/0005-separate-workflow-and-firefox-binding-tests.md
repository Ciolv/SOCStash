<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0005: Separate browser workflow tests from Firefox binding tests

**Status** Accepted for fixture, temporary installation and signed restart checks.

### Context

The shared application, rendered UI, and actual Firefox binding fail in different ways.
A fixture can reproduce a keyboard interaction or sidebar layout without proving that Firefox
loaded the extension, enforced a host permission, or restarted the background context.

### Decision

- Use **xUnit** for shared application rules and use cases with controlled time and test adapters.
- Use **bUnit** for Blazor component behavior.
- Use **Playwright** for browser-rendered workflows on deterministic fixtures. These tests
  do not need a preconfigured Firefox profile and can run in CI.
- In CI and on development machines, exercise the current unsigned ZIP in a fresh Firefox profile.
  Use an isolated hosted runner in CI with read-only repository access and no signing credentials.
  Use WebDriver BiDi for temporary installation because Playwright has no Firefox add-on installation API.
  Keep packaging in the shared command so the test exercises the same files a developer loads manually.
- Check persistence across restarts separately. Reopen a dedicated profile with signed SOCStash
  already installed. Keep personal profiles out of testing and CI independent of local profiles.
- Use **ArchUnitNET** to enforce inward dependencies.
- Verify native permissions, exact-match injection, sidebar lifecycle, clipboard behavior, and
  background recovery with the packaged extension in Firefox.

### Alternatives and consequences

Fixture tests cannot prove Firefox accepts the packaged resources. A previously installed copy can pass
a restart check even if the current build fails to start. Conversely, Firefox removes temporary installations
on restart, so they cannot verify permanent installation. See the [browser test guide][guide] for both checks.
Exercise browser-owned UI, host permissions and background recovery with [native Firefox checks][native].

[guide]: ../docs/how-to-guides/run-browser-tests.md
[native]: ../docs/how-to-guides/check-firefox-integration.md
