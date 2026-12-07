<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Run browser tests

### Run the Blazor smoke test

From the repository root, with the .NET SDK and Node.js 24 LTS installed:

```shell
npm ci
npx playwright install firefox
npm run test:browser
```

Playwright starts the Blazor host at `http://127.0.0.1:5255` and verifies that its home page
renders in a fresh Firefox session. CI runs this suite without an extension or a local profile.

### Reopen a Firefox profile with SOCStash installed

This local check requires an installable SOCStash `.xpi`. The repository does not yet produce one.
Once you have a package that the Playwright Firefox build accepts:

1. Run `npm run test:firefox:profile` from the repository root. This opens a headed browser with
   the dedicated, Git-ignored profile at `.playwright/firefox-profile/`.
2. In that window, open `about:addons`. Choose **Install Add-on From File** from the gear
   menu, select the `.xpi`, and confirm the installation. Use a permanent installation so it
   survives a restart. Close the Firefox window when finished.
3. Run `npm run test:firefox:extension`. Playwright reopens the same profile and checks that
   Firefox records SOCStash as enabled.

Use the dedicated profile for this check. Playwright does not install the package or bypass
Firefox's signing requirements. This smoke check does not exercise permissions, injection, or
the native sidebar. See [ADR 0005](../../adr/0005-separate-workflow-and-firefox-binding-tests.md)
for the division between browser workflow tests and Firefox binding checks.
