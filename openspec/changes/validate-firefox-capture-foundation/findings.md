<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox capture foundation findings

## Packaged Firefox

The fixture XPI passed ZIP integrity verification. Its extension ID is
`capture-foundation-fixture@socstash.test`. Build it from the repository root:

```shell
zip -j .playwright/capture-foundation-fixture.xpi tests/playwright/firefox-extension/fixture/manifest.json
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

## Current verdicts

- Document activation under `CAP-01` and `BIND-01`: inconclusive. The entry probe has not run.
- Background hosting and recovery under ADR 0002 and ADR 0003: inconclusive. The controlled C#
  tests passed, but no packaged background command or IndexedDB interruption was exercised.
