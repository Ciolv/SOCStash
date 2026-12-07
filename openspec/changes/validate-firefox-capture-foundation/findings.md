<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox capture foundation findings

## Packaged Firefox

The fixture XPI passed ZIP integrity verification. Its extension ID is
`capture-foundation-fixture@socstash.test`. Build it from the repository root:

```shell
fixture=tests/playwright/firefox-extension/fixture
dotnet publish "$fixture/managed/CaptureFoundation.Fixture.csproj" -o .playwright/managed-fixture
zip -j .playwright/capture-foundation-fixture.xpi "$fixture/manifest.json" "$fixture/probe.html" "$fixture"/*.js
(cd .playwright/managed-fixture/wwwroot &&
  zip -qr ../../capture-foundation-fixture.xpi _framework -x '*.br' '*.gz')
unzip -t .playwright/capture-foundation-fixture.xpi
```

In the dedicated `.playwright/capture-foundation-profile`, Playwright Firefox 159.0 (build 1572)
launched headlessly, but the fixture XPI placed in the profile's extension directory was removed
and its ID was absent from `extensions.json` after closing. The attempted unsigned profile
installation did not verify persistence. The exact rejection reason was not captured.

Firefox Developer Edition 162.0b5 passed the persistence check using the same unsigned XPI.
The [Mozilla signing guide](https://support.mozilla.org/en-US/kb/add-on-signing-in-firefox)
documents support for unsigned test extensions in Developer Edition.

1. Copy the XPI into a fresh dedicated profile at
   `extensions/capture-foundation-fixture@socstash.test.xpi`.
2. Set `xpinstall.signatures.required` to `false` and `extensions.autoDisableScopes` to `0`
   in that profile only.
3. Run Developer Edition twice with `--headless --no-remote --profile <absolute-profile-path>`
   and `--screenshot <absolute-output-path> about:blank` for a clean exit on each run.
4. After the second exit, verify the fixture ID in the profile's `extensions.json`. Firefox
   recorded `active: true` and `signedState: 0`.

Both Developer Edition launches succeeded outside the command sandbox. The same headless
command crashed inside it. The persistence check used the Firefox executable directly,
not the pinned Playwright Firefox launcher. For this setup, plan manual checks for native
permission prompts, browser-owned sidebar state, and background interruption unless separate
Firefox tooling can drive them. None of those operations were checked in this smoke test.

## Document activation

Firefox Developer Edition 162.0b5 ran the packaged probe against a loopback-only synthetic HTTP
server at port 8765. Mozilla Marionette drove a click on the extension's options page. The disposable
profile suppressed the native optional-permission prompt for this automated run, but
`permissions.request` and `permissions.contains` both returned true. This does not test the prompt.

To reproduce manually, install the current fixture package in a dedicated Developer Edition
profile, serve synthetic HTML on `127.0.0.1:8765` for all requested paths, and open the
fixture's options page. Click **Grant fixture access and run** and accept the native permission
request if shown. The probe opens background tabs, reports counts, and closes those tabs.

| Registration             | Fixture path and query                   | Already open | Newly loaded |
| ------------------------ | ---------------------------------------- | -----------: | -----------: |
| Path-specific            | `/allowed` (positive control)            |            1 |            1 |
| Path-specific            | `/other`                                 |            0 |            0 |
| Host-wide query fallback | `/allowed?mode=allow` (positive control) |            1 |            1 |
| Host-wide query fallback | `/allowed?mode=deny`                     |            0 |            1 |
| Host-wide query fallback | `/other`                                 |            0 |            1 |

The host-wide fallback in `BIND-01 §5–6` is **unsupported as a way to satisfy `CAP-01 §1`** on
new documents. A content script cannot undo the fact that it ran by returning early. Exact
one-shot dispatch worked for the already-open fixtures. This does not establish that all
query-specific entries require fallback. Before product capture, determine which entries can be
registered exactly and choose exact dispatch or explicit rejection for entries that cannot.

## Shared C# command rules

The xUnit executable passed all three collected tests, including the two fixture ordering cases.
The controlled adapter held both transactions pending, then applied them in either order. The
pair was written once to the stash active at that point, and the other stash was unchanged.
This tests the application rule only, not Firefox concurrency or IndexedDB.

The sandbox denied the .NET test CLI's named pipe. After it built the test project, running the
generated xUnit executable directly succeeded:

```shell
dotnet tests/SOCStash.Core.Tests/bin/Debug/net11.0/SOCStash.Core.Tests.dll
```

## Packaged background commands

The fixture's WebAssembly host compiles the same C# source file as the xUnit project. Its Firefox
event page loads the runtime on demand and invokes the C# rule inside the IndexedDB write
transaction. The fixture has no sidebar. Its options page only sends commands and displays
results.

On Developer Edition 162.0b5, with the background idle timeout set to 1,000 ms in the disposable
profile, the instance ID changed between the initial ping and the first command. Both writes
were issued without waiting for the first one to finish. Append followed by select wrote the
pair once to A. Select followed by append wrote it once to B. The other stash preserved its seed
pair in both runs, and the final pointer was B in both runs. These results match the xUnit cases.

To reproduce, install the full fixture package in a dedicated Developer Edition profile with
`extensions.background.idle.timeout` set to `1000`. Open the fixture options and choose
**Run background probe**. Compare the initial and command instance IDs and the two state
snapshots. Enable the shortened timeout in this disposable profile only.

## IndexedDB interruption and restart

The fixture updates the stash set and active pointer in one IndexedDB record. For the before-commit
case, it queues reads after the write request succeeds to keep the transaction open until the
background event page suspends. For the after-commit case, the transaction completes before the
checkpoint, but the command response remains pending. In both runs Firefox suspended the event
page, rejected the pending response, and started a new instance for the state read.

| Interruption point                         | State after background restart    | State after Firefox restart |
| ------------------------------------------ | --------------------------------- | --------------------------- |
| Write succeeded, transaction not committed | A and B intact, active A          | Same                        |
| Transaction committed, response pending    | A and B intact, C added, active C | Same                        |

The active pointer resolved to an existing stash in each snapshot. C's committed fixture pair
survived both restarts. These are Firefox event-page suspension and browser-process restart
checks, not a simulation of disk failure or a production storage schema.

To reproduce, choose **Interrupt before commit**, verify a rejected reply and changed
background instance ID, then close Firefox. Reopen the same profile and choose
**Read persisted state**. Repeat with **Interrupt after commit**. Compare the complete state
shown before and after each browser restart. Marionette drove these button presses in the
automated run and the harness asserted the full state and changed instance IDs.

## Current verdicts

- **Document activation:** Unsupported for the tested host-wide `BIND-01` fallback under `CAP-01`.
  Reconcile the binding before proposing product capture. The path-specific positive control passed.
- **Background hosting and durability:** Supported for the measured Developer Edition fixture.
  Treat the WebAssembly background as a candidate for ADR 0002, not a permanent hosting decision.
  These checks do not qualify the fixture against the project's minimum Firefox version or test
  the native permission prompt.
