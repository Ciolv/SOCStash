<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Build and run SOCStash

Run the sidebar in a fresh Firefox session and inspect a test report. You can leave your regular browser profile alone.

## Build the checkout

Use a POSIX shell in the repository root, Node.js 24 LTS and the .NET 11.0.1xx SDK specified in
[global.json](../../global.json). Install dependencies and the Firefox build that matches Playwright.

```shell
npm ci --ignore-scripts
npm run check:setup
npm run playwright -- install firefox
npm run build:firefox:scripts
dotnet build SOCStash.slnx
dotnet test --solution SOCStash.slnx --no-build
```

Look for a passing summary across Core, Sidebar, Architecture and Package. The script build generates
browser JavaScript from TypeScript. Edit the sources under `src/SOCStash.Browser.Firefox/scripts/`.

## Exercise the sidebar

Leave port 5255 free. Playwright starts and stops the Blazor host and records each test in the preferences suite.

```shell
export PLAYWRIGHT_HTML_OPEN=never
export PLAYWRIGHT_HTML_OUTPUT_DIR=.playwright/report
npm run test:browser -- preferences.spec.ts --trace on --reporter=html
npm run playwright -- show-report .playwright/report
```

![Playwright lists passing tests for icons, keyboard navigation, layout and theme](../images/developer/report.png)

Choose **View Trace** below the test about adapting to width and
[inspect its trace](../how-to-guides/trace-a-sidebar-test.md).
Stop the report server with Ctrl+C.

## Try it yourself

```shell
dotnet run --project src/SOCStash.Browser.Firefox --no-launch-profile -- --urls http://127.0.0.1:5255
```

Open <http://127.0.0.1:5255> and choose **Preferences** from the application menu. Select **Appearance**,
choose **Dark** and reload. The choice should persist. Stop the host with Ctrl+C.
For toolbar actions and native permission prompts,
[build a Firefox package](../how-to-guides/run-browser-tests.md#build-a-firefox-package).
