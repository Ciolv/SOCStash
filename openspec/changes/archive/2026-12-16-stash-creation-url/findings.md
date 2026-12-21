<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Creation URL verification

## Packaged Firefox ESR

The Linux run used Firefox 153.8.0 ESR, an unsigned development package accepted by a dedicated test profile,
two native browser windows on an isolated display, and synthetic HTTP records served by a local fixture.

- Enabled the fixture through the Firefox toolbar and its native permission prompt. Invoked the actual
  new-stash shortcut with page input focused. The sidebar showed the recorded address and page focus stayed put.
- Created from two windows with different query and fragment record URLs. Each window recorded its own active tab.
  Repeating creation from either window activated the existing owner without adding another stash.
- Activated the saved URL from the second sidebar. Only that window gained a tab, which was foregrounded,
  and the original tabs remained open.
- Used Set from current tab on a different record in the second window. Both sidebars showed the new address
  and the committed source was `user`.
- Closed the native sidebar immediately after the final URL input. Reopening showed the sanitized address
  with the query and fragment intact. Restarting Firefox in the same profile kept the stash and its URL active.
- Revoked the host grant. Set from current tab became unavailable and New stash still created a URL-less stash
  with a notice explaining how to set it later.

## Automated checks

- The .NET suite passed 133 tests, including shared rules, sidebar behavior, and six ArchUnitNET checks.
- Vitest passed 94 tests. The adapter checks exercise credential stripping, tab and grant changes, shortcut
  feedback, and cancellation and teardown ordering. TypeScript compilation, ESLint, and formatting checks passed.
- The rendered Firefox suite passed 45 workflows with two workers. The URL workflows check exact copying,
  reflow at 196 px, competing views and claims, absence of capture backfill, and rollback on transaction abort.

## Verification limits

The packaged run did not cover signed installation, non-Linux platforms, abrupt process termination during a
URL write, or the operating system clipboard. Exact clipboard content was verified with the rendered adapter.
Grouping, automatic resume offers, and the general pair editor teardown gap remain outside this change.
