<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Stash retention verification

## Verified

- `dotnet test --solution SOCStash.slnx --no-restore` exercises the shared clock, legacy stash numbers,
  pin and unpin activity, and the strict expiry boundary. Sidebar tests check focus, settings validation,
  deadline refresh, stale drafts, and expired-copy rejection. ArchUnitNET checks the existing dependency rules.
- `npm run test:unit` checks setting bounds, no fallback on storage failure, command ordering, sender
  restrictions, view wake refresh, and native text-selection copy precedence.
- `npm run test:browser -- --workers=2` checks two rendered 196 px views, keyboard pinning, a decreased
  duration down to 1 minute, preserved pinned state, and replacement in both capture paths.
  The transaction workflow forces a write abort, reads back the unchanged state, and races two commands
  after retry to verify one replacement.
- Packaged Firefox 153.8.0 ESR on Linux was restarted with the same dedicated profile and an unsigned
  development package. A synthetic fixture used the native permission prompt and sidebar. The pin and
  45-minute duration persisted. Both stashes had deliberately aged timestamps before shutdown. Reopening
  kept the pinned stash, removed the overdue unpinned one, and created a new active stash without a removal
  notice or undo toast. With the sidebar closed, keyboard selection and detected capture both saved into
  that replacement.

## Limits

The packaged run aged stored timestamps instead of waiting for the configured idle interval. The tests
simulated transaction abortion, not an abrupt browser or disk failure. Cross-view behavior was verified
in rendered Firefox, not independently in competing native windows. No signed installation or other
operating system was tested.

Use this evidence when reviewing coverage for `STASH-07`, `STASH-08` and the affected clauses of
`STASH-01`, `STASH-02`, `STASH-03`, `CAP-07`, and `USE-01` at archive time.
