<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Verification findings

## Automated checks

| Check                                               | Result                                     |
| --------------------------------------------------- | ------------------------------------------ |
| `dotnet test --solution SOCStash.slnx --no-restore` | 128 passed, including 6 ArchUnitNET checks |
| `npm run test:unit`                                 | 77 passed                                  |
| `npm run test:browser -- --workers=2`               | 43 rendered Firefox workflows passed       |
| `npm run lint` and `npm run format:check`           | Passed                                     |

The [transaction tests](../../../../tests/playwright/workflows/stash-transactions.spec.ts) verify that an aborted
write leaves the old state intact, a concurrent capture invalidates confirmation, competing deletions produce
one replacement, and an expired target cannot delete its replacement. The
[rendered sidebar tests](../../../../tests/playwright/workflows/pair-removal.spec.ts) verify draft preservation,
keyboard confirmation, and stale control cleanup in two 196 px views without a host grant.

## Packaged Firefox ESR

Used an unsigned, trimmed package in a dedicated headless Linux Firefox 153.8.0 ESR profile. With two native
sidebars open, deleting an inactive pinned stash left the active stash selected in both windows.
Deleting the active stash selected the fresh replacement in both. Each confirmation initially focused Cancel.
Closing and reopening the sidebar showed only the replacement and no undo.

After explicitly enabling a synthetic site, detected keyboard capture with the sidebar closed saved to the
replacement. A full browser restart in the same profile confirmed that both deleted stashes were absent
and the replacement was still active with the captured pair.

This smoke check did not cover signed installation, other operating systems, or forced termination during a
write. Write abort and competing commands were exercised in the deterministic IndexedDB workflow instead.
