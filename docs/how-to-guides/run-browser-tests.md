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

This local check requires an installable SOCStash `.xpi`. Build a development package from
the repository root:

```shell
npm run build:firefox:scripts
dotnet publish src/SOCStash.Firefox/SOCStash.Firefox.csproj -o .playwright/activation-publish
(cd .playwright/activation-publish/wwwroot && zip -qr ../../socstash.xpi . -x '*.br' '*.gz')
```

The resulting package is unsigned. Use a dedicated test profile with a Firefox build that
accepts it, or use a signed package for the Playwright profile smoke check below.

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

### Check toolbar activation in Firefox ESR

1. Install the package in a dedicated Firefox ESR test profile. Keep the sidebar closed.
2. Open a synthetic HTTP or HTTPS site on the scheme's default port, then open SOCStash
   from the Firefox toolbar. Confirm that the popup identifies the site without asking
   for host access yet.
3. Choose **Enable on this site** and respond to Firefox's permission prompt. Denying
   access leaves an inactive entry. Allowing access activates the displayed host pattern.
4. Choose **Manage sites** to open the sidebar. Remove the entry and check that the host
   permission is released unless another entry still needs it.

Path- and query-restricted entries can be retained in the sidebar but remain inactive
until exact reload-free activation is verified.

### Check selection capture in Firefox ESR

1. Enable the synthetic site using the toolbar flow above and accept the host permission prompt.
2. Hold **Ctrl** when you start selecting ordinary page text. You can release Ctrl after the
   selection gesture starts. Alternatively, select text normally and press **Ctrl+Shift+X**.
3. Enter a field name in the prompt and press **Enter** or choose **Save**.
4. Open **Manage sites** from the toolbar and verify that the value appears in the active stash.

Repeat either gesture with the sidebar closed to verify that capture does not depend on it.

### Edit a captured pair

Open the active stash in the sidebar and double-click a key or value, or use its Edit button.
Press Enter to save or Escape to cancel. Tab and Shift+Tab save and move between fields.
Duplicate edits offer Discard change or Delete this pair. Deletion in this prompt cannot be undone.

Save with Enter before closing the sidebar. A valid edit left open when the sidebar closes can be
lost without notice. This known issue is deferred until after the MVP.
