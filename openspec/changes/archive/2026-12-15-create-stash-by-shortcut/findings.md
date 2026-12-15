<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox shortcut feasibility

## Method

Firefox 153.8.0 ESR on Linux ran an unsigned SOCStash development package in a throwaway profile.
A probe added a native `Alt+Shift+N` command and logged the callback's tab data. It tried opening the
real SOCStash sidebar immediately, after a top-level frame lookup, and after a timer. It did not create
stashes or write to the fixture page. The harness served synthetic sites and sent X11 keyboard events
on an isolated Xvfb display. The authorized site was enabled through the toolbar permission prompt.
The inactive-path and revoked cases were confirmed through the activation coordinator.

## Results

- **Active site, sidebar closed:** Immediate opening worked. The next native key event reached the same page
  input, with no blur.
- **Active site, sidebar open after same-host navigation:** The callback reported the new URL. Typing still
  reached the same input without blur in the single-window run.
- **Active site, two Firefox windows:** The immediate call opened SOCStash only in the invoking window.
- **Active site, await top-level frame lookup:** Firefox returned the frame's document ID but rejected
  opening with a user-input-handler error. Waiting for a timer produced the same rejection.
- **Unconfigured site, inactive path entry on a granted host, and revoked site:** The callback still
  supplied tab data and the unguarded probe opened the sidebar.
- **Active site, stopped event page:** The shortcut woke the event page and invoked the handler before its
  initial activation check completed.

The native callback supplied the tab ID, window ID, URL, and load status. It did not supply the
top-level document ID or SOCStash activation state. Firefox's [command event][command] grants temporary
`activeTab` access, so the presence of the URL does not imply a persistent host grant. The
[sidebar API][open] needs the original user-action handler and has no option to defer opening.

## Requirement conflict

The probe confirms focus preservation and window routing, but does not establish a safe synchronous
authorization path for `BIND-02 §3` and `STASH-05 §3–4` together. Opening first can expose a sidebar
on an inactive site. Opening after current authorization loses the gesture. A warm in-memory decision
does not cover the first command on a cold event page, and loading a persisted decision would also
require waiting. This spike did not verify such a cache against navigation and revocation races.

The feature decision after the probe was to open the extension sidebar on the explicit shortcut and
then verify eligibility for creation. On an inactive site, the opened sidebar can offer activation,
but this separate action does not replay the stash command. The opening and authorization results
above describe the feasibility probe, not the finished implementation.

## Implemented binding verification

A separate run used the actual built SOCStash package, Firefox 153.8.0 ESR, a dedicated Linux test
profile, and synthetic sites. The initial inactive-site invocation opened the sidebar, offered
activation, left the page input focused, and did not open a permission prompt or create a stash.
The sidebar action then exercised the native denial and grant prompts. Neither result created a stash.

After grant, invocations with the sidebar open and closed created separate stashes, confirmed each
committed label on the page, and retained page keyboard input. A stopped background recovered and
created another stash, and the next detected pair went into that stash. On a Firefox internal page,
the shortcut opened the sidebar and explained that the page was unavailable without creating a stash.
Clearing the native binding displayed the notice and left New stash available. Restarting the same
profile kept the last shortcut-created stash active.

## Automated verification

- .NET: 104 tests, including architecture checks and sidebar editor interruption.
- Vitest: 77 tests, including command ordering, editor coordination, registration recovery,
  document changes, and grant revocation.
- Rendered Firefox: 40 workflows, including two-view sidebar refresh, rollback of an aborted
  shortcut write, capture into the newly active stash, the narrow activation offer, and page feedback.

The native checks used an unsigned package. Multiple-window routing was checked in the feasibility
probe. The implemented binding was verified in one native window, not competing native editors
or other operating systems.

[command]: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/commands/onCommand
[open]: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/sidebarAction/open
