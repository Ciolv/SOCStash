<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The [sidebar's creation handler][panel] resolves its local editor before sending the create command.
The [background][background] runs the command through retention and broadcasts committed changes.
The [activation coordinator][coordinator] authorizes current top-level documents for capture, but that
check is asynchronous and the native Firefox sidebar requires the opening call inside the user-action
handler before its first await ([BIND-02 §3][binding]). There is no registered new-stash command today.

## Goals / Non-Goals

**Goals:** Reuse the transactional creation path, keep authorization in Firefox adapters, and make the
shortcut observable without moving page focus.

**Non-Goals:** A separate keyboard stash store, new permission scopes, settings for the key binding, or a
general-purpose editor recovery or notification service.

## Decisions

1. **Open first, then authorize creation.** The [packaged Firefox probe][findings] confirmed that a
   native command can open the sidebar without moving focus, but an awaited check loses the gesture.
   Call the sidebar API before any await. The explicit shortcut permits opening the extension-owned
   view, not touching or activating the page. Verify the initiating tab, window, current top-level
   document, and actual activation through the coordinator before considering creation. Do not equate
   temporary `activeTab` access or a persistent host grant with active configuration. Recheck the
   document and authorization at the durable command boundary.

2. **Share the existing creation workflow.** Bring both entry points through the same stash command
   and retention transaction. Resolve pending drafts through the existing interruption path, including
   pending commits caused by the page regaining focus. The background must obtain an explicit result
   from affected live editors or know there is no such draft before dispatching. A disconnected editor
   with a known unresolved draft is not approval. Keep pair validation, conflict detection, and rename
   recovery with their existing owners rather than reimplementing editor rules in the command handler.
   Correlate each invocation, scope replies to that invocation, and use existing dispatch ordering.
   Check absent, starting, and multiple sidebar views so a newly started view cannot hide a prior draft
   or interpret a change notification as a second create. Do not make a Blazor view necessary for a
   closed-sidebar create with no unresolved draft.

3. **Use committed results for accessible feedback.** Format feedback from the resulting stash identity
   and label, not a later read of whatever stash is active. Reuse localized creation text and existing
   extension status and feedback surfaces where practical. Show confirmation in the initiating page
   workflow through the authorized document adapter without taking focus, even if the sidebar was
   already open. Recheck document identity before delivering feedback. Announce results through an
   appropriate live status region and keep ordinary sidebar creation off the page. A changed-state
   broadcast alone cannot reliably attribute success to this invocation.

4. **Offer activation only in the invoking window's sidebar.** Route the result to that window,
   including a sidebar still loading, without storing open state or reopening it on delivery. Offer
   activation or access recovery only for a supported site, using a site pattern rather than path
   or query content in the UI. Keep the offer scoped to the initiating tab and document, clear it
   on navigation or switching away, and do not infer a site from another window. If the page cannot
   be verified or enabled, show an explanation instead. Do not use page instrumentation to deliver it.

5. **Use a separate user action for permission.** Reuse the activation controls and coordinator for
   adding an eligible site or restoring access. The analyst's explicit action starts the optional
   host request inside the click. Use the site shown in the offer, never silently retarget that
   gesture, and discard obsolete offers. Complete activation using the existing permission and
   reconciliation rules. Do not replay creation on grant, denial, or dismissal.

6. **Detect an unbound command separately.** Read Firefox's command registration rather than guessing
   that the requested default took effect. Surface a localized notice in an existing extension view
   without opening it. Track whether the notice was presented for the current unavailability period so
   reopening the view does not repeat it, and clear that state when registration returns. Do not add a
   shortcut editor or infer conflicts when Firefox reports a usable replacement binding.

## Risks / Trade-offs

- **Native behavior is not covered by rendered tests.** Verify gesture lifetime, authorization, real focus,
  closed and open sidebars, and registration recovery with the packaged extension before claiming coverage.
- **Opening the sidebar is independent of writing a stash.** A shortcut can open the view before an
  inactive site, unresolved draft, or storage failure is known. Never show uncommitted state as success
  or close and reopen the sidebar to compensate. An inactive result must not resolve or discard a draft.
- **Draft resolution and creation are ordered operations.** If the draft saves and creation then fails,
  keep the valid saved edit. Do not silently roll it back or retry creation after an ambiguous response.
- **The existing URL-ownership gap remains.** Both entry points use current fresh-stash behavior until
  `STASH-10 §7` is implemented in the shared path.

## Migration Plan

No stash record migration. Any notice state belongs to extension settings, not to stash records.
Reverting the shortcut removes the new entry point without invalidating stashes already created.

[panel]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[background]: ../../../../src/SOCStash.Firefox/scripts/activation/background.ts
[coordinator]: ../../../../src/SOCStash.Firefox/scripts/activation/coordinator.ts
[binding]: ../../../../docs/reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[findings]: findings.md
