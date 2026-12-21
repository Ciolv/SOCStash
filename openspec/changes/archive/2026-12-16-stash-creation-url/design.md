<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

[StashCommands] owns stash identity and retention. The Firefox [dispatcher] runs Core transitions inside the
existing IndexedDB read-write transaction. [New stash] sends a bare create command after resolving editors,
while the [shortcut] opens the sidebar synchronously, validates its originating document, and then sends the
same underlying command. Neither records a stash URL. Pair source URLs are separate capture metadata and are
not a source for this feature. See the [proposal] and [spec delta] for the product scope.

## Goals / Non-Goals

**Goals:** Make URL ownership and active selection atomic, keep tab access in the Firefox adapter, and make
credential removal consistent across observation, set-from-tab, and manual editing.

**Non-Goals:** A separate URL index or settings store, extension-wide navigation observation, host-page changes,
or storing and interpreting any application state that is not represented in the URL.

## Decisions

### Capture window-scoped metadata without broadening access

Resolve an initiating window ID from the sidebar or the Firefox shortcut callback. Start
`tabs.query({ active: true, windowId })` when the analyst invokes the action, before awaiting open editors,
but do not apply the command until those editors are resolved. Shortcut opening still happens synchronously.
Use the invocation's tab context to reject a switched tab rather than substituting a later URL.

Keep grant checks in the background. Share the existing allowlist and persistent origin-grant logic, but keep
tab metadata eligibility distinct from content registration and capture authorization. Never treat a URL exposed
by temporary `activeTab` access as proof of a persistent grant. Recheck relevant authorization and tab identity
before admitting the URL at dispatch. For sidebar New stash, unavailable or stale metadata falls back to a
normal URL-less create, without prompting or retrying. Set from current tab leaves committed state unchanged on
failure. The shortcut keeps its existing stricter checked-document behavior. Do not query for a focused window
as a fallback, read page content, or request the `tabs` permission.

### Parse for validity without using serialized parser output as identity

Put platform URL validation and userinfo removal in one Firefox adapter boundary. Validate the sanitized input
as an HTTP or HTTPS URL with the browser parser, but do not store the parser's canonical serialization.
Use the original spelling of the non-userinfo components so default ports, percent escapes, query ordering,
and hash routes are not erased by serialization. Verify the sanitizer against parser-recognized authority
syntax, including literal or encoded `@`, parser-tolerated separators, and `@` outside the authority.
Do not infer ownership using the site's allowlist pattern or a future resume match key.

Pass only the sanitized value, source, and non-sensitive result flags inward. Keep the raw manual text local
to the editor until sanitized, then replace it with the sanitized value when credentials are removed. A parse
error, grant failure, or competing claim must not reflect raw input into messages, logs, storage, or clipboard.

### Commit ownership with normal stash rules

Add nullable URL and source metadata to the stash snapshot. Core compares sanitized values ordinally and
applies a create-or-select transition after existing retention pruning. Reuse normal explicit selection for an
existing owner, including its activity semantics, without issuing a number or relabeling the stash. If a valid
explicit reuse supplies the active selection, do not allocate a spare replacement. Passive initialization,
expiry recovery, and active deletion still create an empty URL-less replacement when needed.

Run URL mutations in the same transaction, keyed by immutable stash ID and expected prior URL and source.
Reject stale or competing writes without changing the losing stash or rejecting unrelated pair changes. Pass the
committed name and number and the create-or-select result out of the transaction for localized feedback.
Compared with checking ownership in the sidebar, this works across competing windows and background restarts.

### Follow sidebar editor and action lifetimes

Keep URL controls in stash details and keep summaries unchanged. Refresh from committed state, restore keyboard
focus by stash ID, and make controls operable at 196 px with wrapping and ellipsis. Use localized labels and
live status feedback. Show current-tab availability for the sidebar's window and recheck when invoked. Keep
manual editing, removal, viewing, copy, and open independent of host access.

Use the existing editor interruption rules and adapt the background-owned rename session pattern for URL
drafts on native sidebar teardown. Send only sanitized drafts or validation status to the background as input
arrives. Serialize save, cancel, and disconnect so a stale session cannot replay a completed or canceled edit.
Keep recovery notices scoped to the originating sidebar. Do not persist raw drafts or rely on blur alone.

Use the existing panel clipboard boundary and a single explicit `tabs.create` call with the originating
window ID and foreground activation. Resolve copy and open against current committed ownership and retention
rather than trusting a cached URL or using an unscoped link. Do not retry either side effect automatically.

## Risks / Trade-offs

- **One URL for several investigations:** Use exact ownership as specified in `STASH-10 §7`, even when a console
  keeps record identity only in memory. An analyst can change or clear a stash URL. Do not infer identity from
  page state.
- **Slow or unavailable Firefox metadata:** Test the window and grant boundary in a native package. Keep the
  no-URL path independent of permission UI and suppress stale data rather than retrying a changed tab.
- **Sidebar teardown can bypass ordinary blur:** Verify validity, cancel, and credential handling in the packaged
  browser, not just component or rendered tests. Follow the [rename design] for close handling and isolation.
- **URLs can be sensitive without userinfo:** Preserve required query and fragment text, but keep it out of
  summary labels, logs, and host-page feedback. Clipboard and navigation remain explicit analyst actions.

## Migration Plan

Read missing URL and source fields as null. Leave existing IDs, numbers, and pair metadata untouched and do not
backfill on startup. The next ordinary write can serialize the optional fields without an IndexedDB upgrade.
An older build can drop unknown fields when rewriting the snapshot, so a downgrade does not preserve new URL
metadata through later writes.

[proposal]: proposal.md
[spec delta]: specs/analyst-stashes/spec.md
[StashCommands]: ../../../../src/SOCStash.Core/Stashes/StashCommands.cs
[dispatcher]: ../../../../src/SOCStash.Firefox/scripts/stashes/store.ts
[New stash]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[shortcut]: ../../../../src/SOCStash.Firefox/scripts/stashes/shortcut.ts
[rename design]: ../2026-12-14-name-analyst-stashes/design.md
