<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Starting a separate investigation currently requires moving from the page to the sidebar. Keyboard creation
is the next focused Must gap in the stash lifecycle now that sidebar creation, naming, and retention are
delivered. It lets analysts keep their place on the page while switching to new work.

## What Changes

- Open the sidebar immediately on the Firefox new-stash shortcut, then check whether the initiating
  page is active ([STASH-05][shortcut], [BIND-02][binding]). Create a stash only for an active page.
- On eligible inactive sites, offer activation or access recovery in the sidebar. Require a separate
  user action to request host access and leave stash creation to a fresh shortcut invocation
  ([STASH-05][shortcut], [CAP-01][activation]).
- Reuse the sidebar creation contract, including draft resolution and committed creation feedback
  ([STASH-04][creation], [STASH-06][naming]).
- Preserve keyboard focus in page content and leave sidebar opening under user control ([USE-01][sidebar]).
- Keep the existing sidebar action available when Firefox cannot register the shortcut.
- Leave URL ownership and reuse ([STASH-10][url]), grouping, general editor recovery on sidebar close, and
  query templates out of scope. Do not change sidebar creation availability or retention policy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Add shortcut creation and an activation option in the sidebar when creation is unavailable.

## Impact

The [coverage index][coverage], [stash spec][spec], and [capture verification][verification] establish existing
sidebar creation and durable active selection. The [manifest][manifest] has no native command declaration.
The [Firefox probe][findings] verified that opening first preserves focus, but opening after an asynchronous
check is rejected. Shortcut routing, the activation offer, and registration feedback are not yet delivered.

The change affects the Firefox manifest, activation coordinator, stash command routing, sidebar editor
coordination, and localized feedback. No new host permissions, storage schema, or runtime dependencies
are planned. The sidebar activation action reuses the existing optional-host-access workflow.

[shortcut]: ../../../../docs/reference/requirements.md#stash-05-keyboard-shortcut-for-a-new-stash
[creation]: ../../../../docs/reference/requirements.md#stash-04-creating-a-stash
[naming]: ../../../../docs/reference/requirements.md#stash-06-naming-a-stash
[sidebar]: ../../../../docs/reference/requirements.md#use-01-stash-view-in-the-browser-sidebar
[binding]: ../../../../docs/reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[url]: ../../../../docs/reference/requirements.md#stash-10-creation-url-as-a-stash-property
[coverage]: ../../../../docs/reference/requirement-coverage.md
[spec]: ../../../specs/analyst-stashes/spec.md
[verification]: ../2026-12-08-capture-selection-into-stashes/findings.md
[manifest]: ../../../../src/SOCStash.Firefox/wwwroot/manifest.json
[activation]: ../../../../docs/reference/requirements.md#cap-01-activation-on-configured-sites
[findings]: findings.md
