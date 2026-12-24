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

### Diagnose a smoke test failure

On failure, download the `browser-smoke-failures` artifact from the GitHub Actions run within seven days.
Look for `error-context.md` and `trace.zip` in the failing test's directory. Open the trace locally with
`npx playwright show-trace path/to/trace.zip`.

To reproduce the CI run locally with a single worker, run
`npm run test:browser -- --workers=1 --trace retain-on-failure`. Results are under `.playwright/results/workflows/`.
Sidebar workflows wait up to 15 seconds for Blazor to enable **Add site** after navigation.
Tests that need stash data also wait up to 15 seconds for the active stash to appear.
Multi-view stash tests allow 60 seconds overall. Subsequent assertions keep their usual timeout.

### Collect Firefox workflow coverage

After installing the dependencies and Playwright Firefox as above, run:

```shell
npm run test:coverage:all
```

This command runs Vitest and the rendered Firefox capture and IndexedDB workflows. It writes
combined TypeScript coverage to `coverage/lcov.info`, which CI imports into SonarQube alongside
the .NET coverage reports. The instrumented scripts live under `.playwright/coverage-scripts/`
and are never packaged. Use `npm run test:coverage` for Vitest-only coverage.

### Reopen a Firefox profile with SOCStash installed

This local check requires an installable SOCStash `.xpi`. Build a development package from
the repository root:

```shell
npm run build:firefox:scripts
dotnet publish src/SOCStash.Browser.Firefox/SOCStash.Browser.Firefox.csproj -o .playwright/activation-publish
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
4. Choose **Open sidebar**, then **Managed sites** from the application menu.
   Remove the entry and check that the host
   permission is released unless another entry still needs it.

### Check a constrained site

1. Open a local fixture on port 8080 at `/capture-demo.html?case=Blue`. Remove any broader entries.
2. Add `http://127.0.0.1:8080/capture-demo.html?case=Blue` and grant access. Check Ctrl outlines
   in both the existing tab and a newly opened matching tab.
3. Change the query to `?case=blue` using `history.pushState`. Check that outlines and any open
   prompt disappear and that capture shortcuts produce no UI. Restore the original query with
   `history.replaceState` and check that capture returns. A fragment alone should leave it available.
4. Repeat on another port. Confirm capture stays unavailable there and that revoking access
   removes the active controls on port 8080.

### Check selection capture in Firefox ESR

1. Enable the synthetic site using the toolbar flow above and accept the host permission prompt.
2. Hold **Ctrl** when you start selecting ordinary page text. You can release Ctrl after the
   selection gesture starts. Alternatively, select text normally and press **Ctrl+Shift+X**.
3. Enter a field name in the prompt and press **Enter** or choose **Save**.
4. Choose **Open sidebar** from the toolbar and verify that the value appears in the active stash.

Repeat either gesture with the sidebar closed to verify that capture does not depend on it.

### Capture a highlighted field

For a local manual test, serve the [capture demo](../../tests/manual/capture-demo.html) from the
repository root on the HTTP default port:

```shell
python3 -m http.server 80 --bind 127.0.0.1 --directory tests/manual
```

Open `http://127.0.0.1/capture-demo.html` in Firefox, then enable that site through the SOCStash
toolbar. Keep the server running while testing and stop it with Ctrl+C afterward. Port 80 binding may
require local permission or be unavailable if another service is using it. You can also use port 8080
and include `:8080` in the address.

On an enabled site, hold **Ctrl** to highlight visible fields.
Click a highlighted label or value while holding Ctrl to save the pair to the active stash. To use the
keyboard, press **Ctrl+Shift+Space**, move through the candidate buttons with Tab, and press Enter to capture.
Check that **Choose a field to capture** appears above full-width rows with bold field names.
Narrow the window. Long values should wrap and the focused row should stay visible.
Click a page input outside the chooser. The chooser should close without capturing and the input should receive focus.
Reopen the chooser, click its heading and press Escape. The chooser should close and restore focus to the input.
Ctrl+Shift+Y remains available to Firefox.
A selection drag still opens the manual capture prompt.

With Firefox in light mode, choose **Dark** in SOCStash Preferences and reopen the chooser.
Check that the panel is dark. Change the preference to **Light** while Firefox is dark and verify the panel turns light.
Choose **System** to follow Firefox again. Set the OS to light and Firefox's Website appearance to Dark.
Compare the sidebar, toolbar popup, chooser, manual prompt and save confirmation. All should be dark.
Keep the sidebar open and use the Website appearance controls in Firefox Settings to switch between Light,
Dark and Automatic. The visible sidebar should update without clicking back into it or reopening it.
Then set Firefox to Automatic with its system theme and switch the OS appearance.
Check that the open sidebar updates and **System** remains selected in SOCStash.

Firefox exposes its website appearance override through the `browserSettings` permission. Firefox may
ask for approval when installing or updating the extension. SOCStash reads and observes only
`overrideContentColorScheme`. Firefox Settings can change this value without sending an extension event.
The visible sidebar rechecks it every half second in System mode. SOCStash never changes Firefox settings
or exports the resolved browser theme.

Try the demo's **Incident** link. Ctrl-click should capture its text without navigating.
Explicit labels and `aria-labelledby` take priority over an adjacent unbound label.
A single definition following a term is eligible too. Password, hidden, checkbox, radio and file inputs
stay out of the scan. Captured labels can contain internal spaces.

Edit the demo's **Source IP** field. Select part of the current text and press **Ctrl+Shift+X**.
The prompt should show just that part with a blank key. To check a mixed selection, select from
**Before** to **After** in the demo. The preview should include the live field value once.
Save the pair and check that the sidebar shows one value with the original leading zeroes.

### Check declared result fields

In the demo's **Result table**, Ctrl-click **alert-007**. Check for one **Record** pair and confirm
the browser stays on the page. Press **Ctrl+Shift+Space** and choose **Severity** to save **High**.

Table detection requires one named header or one explicit row or column scope. An unlabelled position
or a header shared by several values does not establish a single target. Use manual selection there.

### Edit a captured pair

In the active stash, double-click a key or value, press F2 on a focused field, or choose Edit from its field menu.
Press Enter to save or Escape to cancel. Tab and Shift+Tab save and move between fields.
Duplicate edits offer Discard change or Delete this pair. Deletion in this prompt cannot be undone.

Save with Enter before closing the sidebar. A valid edit left open when the sidebar closes can be
lost without notice. This known issue is deferred until after the MVP.
