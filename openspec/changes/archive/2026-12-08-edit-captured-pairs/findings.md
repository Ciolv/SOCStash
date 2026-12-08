<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox ESR verification findings

An initial headless native-sidebar check used the published extension in Firefox 153.8.0 ESR with a copy
of the dedicated test profile. The test created a stash, inserted a fixture pair, opened the value editor,
entered a valid changed value, waited one second, and closed the sidebar without pressing Enter. On reopening,
the pair still had its original value. The asynchronous blur handler did not commit the edit on teardown.

## Known bug deferred until after MVP

Closing the native sidebar with a valid edit still open can discard the edit without notice. This fails
`CAP-06 §10`. The user has deferred a fix until after the MVP, so do not claim that clause as implemented.
Saving with Enter before closing the sidebar avoids this particular loss.

The temporary test runner and profile are under the ignored `.playwright` tree.

## Packaged persistence and concurrency

Using the published extension and a dedicated profile on Firefox 153.8.0 ESR, two overlapping edit commands
against the same original pair returned Saved and Conflict. The saved value remained after the native sidebar
was closed and reopened, and after Firefox restarted with the same profile. This checks concurrent commands
from one sidebar context, not competing edits from two native windows. The latter remains unverified.

## Automated checks

The following checks passed after correcting an ambiguous sidebar test selector:

- `dotnet test --solution SOCStash.slnx --no-restore`: 39 Core, sidebar, and architecture tests
- `npm run lint`, `npm run format:check`, and `npm run test:unit`: lint, formatting, and 15 unit tests
- `npm run test:browser`: TypeScript build and nine rendered Firefox workflows
