<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst Stashes Specification

## Purpose

Let analysts switch between independent investigations and resume the selected stash after a restart.

## Requirements

### Requirement: First use and creation establish one active stash

The application SHALL provide one profile-wide active stash. It SHALL initialize an empty stash on first use
and make each stash created from the sidebar active, subject to URL reuse (`STASH-01 §1–4`,
`STASH-03 §1–2`, `STASH-04 §1–4, §6–7`, `STASH-10 §7`).

#### Scenario: First capture without opening the sidebar

- **WHEN** an analyst uses capture on an enabled site in a profile with no stashes
- **THEN** the application provides an initial active stash without requiring sidebar interaction
- **AND** feedback identifies the created stash as active and a valid capture can be saved to it

#### Scenario: Create while a stash already exists

- **WHEN** an analyst chooses New stash and no retained stash owns the observed creation URL
- **THEN** a distinct, empty, unpinned stash with a zero capture counter becomes active without a dialog
- **AND** a brief confirmation identifies it by its displayed label
- **AND** an unexpired prior stash remains reachable and its contents are unchanged

#### Scenario: An expired stash was active

- **GIVEN** the persisted active stash has expired, even if another retained stash exists
- **WHEN** the extension next evaluates stash state without an explicit request that reuses a URL owner
- **THEN** it commits the removal and a fresh empty active stash together
- **AND** the replacement receives a new identity and internal creation number
- **AND** the next valid manual or detected capture can save into the replacement without sidebar interaction
- **AND** normal active-stash creation feedback identifies the replacement without announcing expiry

#### Scenario: A detected field initializes the stash

- **WHEN** a pointer or keyboard capture of a detected field creates the destination stash and saves the pair
- **THEN** one non-modal notice names the newly created active stash and identifies the saved key and value
- **AND** later captures into that same stash do not announce creation again

#### Scenario: Name a new stash from a Kibana Security case

- **WHEN** an analyst creates a new stash from a verified case tab with the sidebar or shortcut
- **THEN** the application SHALL use the case title without the application breadcrumb as its initial name
- **AND** it SHALL trim the title and retain up to 64 Unicode scalars under STASH-06
- **AND** the analyst can rename or clear it as usual

#### Scenario: Preserve the fallback or the existing name

- **WHEN** the case title is unavailable or unrecognized, or creation is automatic
- **THEN** a new stash SHALL keep its numbered label
- **AND** selecting an existing URL owner or changing a creation URL SHALL never overwrite a name

### Requirement: Stash selection and captured data are durable

The application SHALL preserve stash identity, order of captured pairs, and slice metadata while switching.
It SHALL persist the stash data and active selection together without partial state
(`STASH-01 §2, §4, §6–7`, `STASH-02 §2–6`, `STASH-03 §3–5`).

#### Scenario: Resume two separate investigations after Firefox restart

- **WHEN** an analyst enables a supported synthetic site on Firefox ESR, captures a labeled value into A,
  creates and activates B, captures a different labeled value into B, and switches back to A
- **AND** Firefox restarts in the same profile
- **THEN** the sidebar shows A as active and A contains only its original pair
- **AND** selecting B shows only B's pair, with neither pair changed or renumbered
- **AND** reopening the view and restoring A do not update A's last activity

#### Scenario: Background interruption around a write

- **WHEN** the background is interrupted before or after a stash-state commit
- **THEN** an uncommitted write does not affect the recovered state
- **AND** a committed write survives even if its response was lost
- **AND** the recovered active selection resolves to an existing stash

### Requirement: Native sidebar reflects committed state

The Firefox sidebar SHALL allow inspection, creation, activation, renaming, pinning, removal, and pair copy without
reading the current page or owning stash state. It SHALL remain user-controlled and reflect the same committed
stash state in every window (`USE-01 §1–9, §11–14`, `STASH-01 §3, §5`, `STASH-03 §7`,
`BIND-02 §1–6, §9–10` within this slice). The new-stash shortcut under `STASH-05 §4` is an explicit
request to open the sidebar even when the current site is inactive.

#### Scenario: Inspect and switch stashes without host access

- **WHEN** an analyst opens the sidebar on a site without access or with an empty allowlist
- **THEN** the expanded switcher shows each visible stash's display label, pair count, last activity, and an accessible
  active indicator, with pinned stashes first and the existing recency order within each set
- **AND** one action, available by keyboard, selects any listed stash
- **AND** the active stash switcher and New stash share a workspace header
- **AND** each stash's label and metadata are grouped in one row
- **AND** the active workspace shows either a clear empty state or numbered, selectable pairs in stored order
- **AND** inactive rows allow access to their pairs and removal actions without changing the active stash
- **AND** the included controls remain operable at Firefox's narrowest sidebar width

#### Scenario: Open and reopen views reflect the same state

- **WHEN** a capture, creation, switch, rename, pin change, expiry, deletion, clear, or undo commits
  while views are open or while one is closed
- **THEN** open views update without manual reload and a reopened view rehydrates from committed state
- **AND** the extension neither opens a closed sidebar to show feedback nor writes to the host page
  in response to sidebar interaction

#### Scenario: Switch between inline stash details

- **WHEN** an analyst activates another stash from the sidebar
- **THEN** the active indicator and inline contents reflect the newly active stash
- **AND** the previous stash retains its summary when listed but no longer shows its contents
- **AND** the keyboard focus indicator remains distinct from the active indicator

#### Scenario: Copy from visible stash details without host access

- **WHEN** an analyst copies a visible pair while inspecting an active or inactive stash with an empty allowlist
- **THEN** the sidebar supports pair copy without requesting host access or changing the active stash

#### Scenario: Secondary actions stay out of the working area

- **WHEN** an analyst opens the sidebar
- **THEN** the active label and available saved URL are visible with other stash summaries collapsed
- **AND** a keyboard-accessible stash menu groups renaming, pinning, URL actions, clearing and deletion
- **AND** destructive actions retain their distinct confirmation flows

#### Scenario: Work at different sidebar widths

- **WHEN** the analyst resizes the sidebar
- **THEN** templates and the stash language selector precede fields in a narrow or medium layout
- **AND** at wide widths fields and query tools share a row
- **AND** resizing keeps the same target, drafts and selections

### Requirement: Create a stash from authorized page content

The Firefox binding SHALL support keyboard creation under `STASH-05 §1–5, §7`, using the creation contract
in `STASH-04 §1–7` for the delivered scope. It SHALL open the sidebar in the initiating window
before checking activation, and SHALL create only after verifying the initiating page under `CAP-01`.
Both shortcut and sidebar creation SHALL apply the same ownership rule (`STASH-05 §2`, `STASH-10 §7`).

#### Scenario: Create from a page with the sidebar closed

- **GIVEN** the sidebar is closed and a page input on an active configured site has keyboard focus
- **AND** no retained stash owns the page's URL
- **WHEN** the analyst invokes the new-stash shortcut
- **THEN** the sidebar opens in that window and shows a distinct new stash as active
- **AND** keyboard input continues to go to the same page input
- **AND** a localized, non-modal confirmation identifies the new stash by its displayed label and says it is active
- **AND** the prior unexpired stash is preserved and the next valid capture goes into the new stash

#### Scenario: Create with the sidebar already open

- **WHEN** the analyst invokes the shortcut from an active configured page while its sidebar is already open
- **AND** no retained stash owns the page's URL
- **THEN** the sidebar stays open without being recreated and shows the new stash as active
- **AND** keyboard focus stays in the page and the confirmation remains visible from the page workflow

#### Scenario: An open editor must resolve first

- **WHEN** keyboard creation is attempted while a pair or stash-name editor is open
- **THEN** a valid draft commits before creation under `STASH-04 §5` and `STASH-06 §6`
- **AND** an invalid, conflicting, or otherwise unresolved draft blocks creation with an accessible error
- **AND** a blocked creation neither discards the draft nor reports success

#### Scenario: The site is inactive but eligible for activation

- **WHEN** the shortcut is invoked on a supported unconfigured site or one whose access was denied or revoked
- **THEN** the sidebar opens or stays open in the initiating window without moving focus out of the page
- **AND** the sidebar identifies the site and offers an accessible action to enable it or restore access
- **AND** the shortcut neither injects into the page, requests access, changes the active stash, nor creates one

#### Scenario: The page cannot be activated

- **WHEN** the shortcut is invoked from an unsupported page, such as a Firefox internal page
- **THEN** the sidebar opens or stays open and explains that the page cannot be enabled
- **AND** it offers no activation action and the shortcut does not create a stash

#### Scenario: The analyst acts on the activation offer

- **WHEN** the analyst chooses the offered activation action
- **THEN** the extension uses the existing site activation flow and presents the outcome in the sidebar
- **AND** activation does not create a stash or replay the shortcut
- **AND** dismissing the offer or denying access leaves the site inactive

#### Scenario: The activation offer no longer describes the initiating page

- **WHEN** the tab or document associated with a pending activation offer is replaced
- **THEN** the obsolete offer is discarded rather than applied to the new page

#### Scenario: Authorization changes during the action

- **WHEN** the initiating document changes or loses authorization before creation is accepted
- **THEN** no new stash is committed by the shortcut
- **AND** neither the old page nor its replacement receives a creation confirmation

#### Scenario: The create operation cannot commit

- **WHEN** the authorized create operation fails to commit creation or reuse
- **THEN** no new stash or changed active pointer is committed by that operation
- **AND** the analyst gets an accessible error rather than confirmation or an automatic retry

### Requirement: Report an unavailable new-stash shortcut

The Firefox binding SHALL report shortcut unavailability under `STASH-05 §6` without disabling the
sidebar creation action or opening a closed sidebar to display the notice.

#### Scenario: Firefox refuses or drops the shortcut

- **WHEN** the extension detects that Firefox has not registered a usable binding for the command
- **THEN** the analyst is informed once for that period of unavailability
- **AND** sidebar New stash remains usable even with no configured site

### Requirement: Distinguish stashes by optional names

The application SHALL use an optional name or a stable localized fallback label according to `STASH-06 §1–2, §8`.

#### Scenario: Preserve fallback labels for existing and newly created stashes

- **GIVEN** a profile saved before stash names were supported
- **WHEN** the profile reopens and the analyst creates a stash
- **THEN** existing stashes keep their original numbers and display labels
- **AND** a new stash gets a permanent internal creation number and a separate fallback label without a prompt
- **AND** the fallback starts one above the highest surviving fallback, including those reserved by named stashes

#### Scenario: An interior gap remains

- **GIVEN** stashes 1, 2 and 3
- **WHEN** stash 1 is deleted and the analyst creates a new stash
- **THEN** its fallback is Stash 4

#### Scenario: Expiry leaves no survivors

- **GIVEN** stashes 1 through 15 have expired and active stash 16 holds a captured pair
- **WHEN** stash 16 expires
- **THEN** the replacement receives Stash 1 and a new identity
- **AND** capture feedback uses the new label

#### Scenario: Reference a named stash consistently

- **WHEN** a rename is saved
- **THEN** the list, any visible stash header, and subsequent stash actions and confirmations use the committed name
- **AND** manual and detected capture feedback use the label of the stash that received or already contained the pair
- **AND** removing the name restores the stash's own fallback label in all those places

### Requirement: Rename a stash inline without changing its identity

The application SHALL support inline naming of any listed stash according to `STASH-06 §3–5, §7, §9`.

#### Scenario: Open and save the editor without activating the stash

- **WHEN** the analyst double-clicks an inactive stash's label or activates its explicit Rename control
- **THEN** focus moves to an inline editor for that stash without changing the active stash
- **AND** Enter saves a valid name, closes the editor, and returns focus to the same stash's controls
- **AND** the commit updates activity and leaves the stash number, pairs, capture counter, and pair order intact
- **AND** the new name is visible in other open sidebars and after restarting Firefox

#### Scenario: Validate a rename or restore the fallback label

- **WHEN** the analyst submits a rename
- **THEN** the application trims the name and allows it to match the name of another stash
- **AND** a blank result clears the name without changing the stash number
- **AND** an overlong name or one with an embedded line break is not saved and produces an inline error

#### Scenario: Cancel a rename

- **WHEN** the analyst presses Escape in the rename editor
- **THEN** the editor closes without committing its draft or recording activity
- **AND** focus returns to the same stash's controls and the committed label is shown

#### Scenario: Renaming changes recency

- **WHEN** a saved rename changes a stash name
- **THEN** the activity time resets expiry and participates in stash and group ordering
- **AND** the row and its group may move within their pin tiers without changing the active stash or pair order

### Requirement: Resolve an interrupted rename safely

The application SHALL apply `STASH-06 §4, §6` and `CAP-06 §10, §17` when an editor loses focus
or another stash action interrupts it.

#### Scenario: Focus leaves the rename editor or the native sidebar closes

- **WHEN** the analyst leaves the rename editor without starting an interrupting stash action or closes the sidebar
- **THEN** the valid name is saved or the invalid text is reverted with a notice
- **AND** if the view was closed, it shows the result or any notice on reopening without opening automatically

#### Scenario: Another stash action interrupts a rename

- **WHEN** the analyst starts to create or switch stashes with a rename open
- **THEN** the action proceeds only after a valid rename commits
- **AND** an invalid rename remains editable and blocks the action with an error

#### Scenario: A pair edit is open when renaming begins

- **WHEN** the analyst starts a rename with a pair edit open
- **THEN** the pair draft is saved first if valid
- **AND** an unresolved draft blocks renaming without silently discarding the pair text

#### Scenario: A rename cannot commit

- **WHEN** storage rejects the rename or another view has already changed the target name
- **THEN** the extension does not report success or overwrite the newer label silently
- **AND** the analyst receives a notice and can recover the draft

### Requirement: Pin or unpin a stash

The application SHALL persist a reversible pin state per stash and reflect it in the sidebar under
`STASH-08 §1, §3–7`, `STASH-01 §3, §5–7`, and `USE-01 §11`.

#### Scenario: Keep an inactive investigation available

- **WHEN** an analyst uses the keyboard-accessible pin control on an inactive stash
- **THEN** the committed state is visible and accessible in the row, including at the minimum sidebar width
- **AND** the stash moves into the pinned set without becoming active or changing its pairs
- **AND** the state remains pinned across sidebar close and Firefox restart

#### Scenario: Unpin an older investigation

- **WHEN** an analyst unpins a stash that has outlasted the configured idle duration
- **THEN** its idle period starts at the unpin commit and the stash returns to the unpinned set
- **AND** no other stash's activity timestamp or pin state changes

#### Scenario: Clear a pinned stash

- **WHEN** an analyst confirms clear or deletes an individual pair from a pinned stash
- **THEN** the existing action remains available and does not change the pin state (`CAP-07 §15`)

### Requirement: Configure one idle duration

The application SHALL expose and persist the profile-wide duration under `STASH-07 §2, §4`.

#### Scenario: Update the retention setting

- **WHEN** the analyst saves a valid duration in the sidebar, even without site access
- **THEN** the new duration governs the next evaluation across all views and survives restart
- **AND** increasing it retains stashes still present within the new window but never resurrects a removed stash
- **AND** decreasing it removes newly overdue stashes at the next evaluation

#### Scenario: Reject invalid duration

- **WHEN** the analyst enters a fraction or a value outside the range in `STASH-07 §2`
- **THEN** the previous setting remains effective and the control shows an accessible validation message

### Requirement: Enforce retention before stash use

The application SHALL evaluate inactivity under `STASH-07 §1, §3, §5–12` and `STASH-08 §2`.
Apply the policy no later than the next extension interaction. Maintenance SHALL act only on extension
data and SHALL NOT create expiry notices or undo actions.

#### Scenario: Restart after an idle period

- **GIVEN** a profile contains an overdue inactive legacy stash, an equally old pinned stash, and a stash at the idle boundary
- **WHEN** Firefox restarts and the sidebar is opened
- **THEN** the overdue unpinned stash is absent and its data is permanently removed
- **AND** the pinned stash and the stash exactly at the boundary survive that evaluation
- **AND** restoring a surviving active stash does not extend its lifetime

#### Scenario: The toolbar popup is the first interaction after expiry

- **GIVEN** an unpinned inactive stash passed its deadline while the sidebar was closed
- **WHEN** the analyst opens the toolbar popup, even on an unavailable site
- **THEN** the background removes the expired stash without waiting for another action
- **AND** the popup receives no stash data and requests no site access for maintenance

#### Scenario: Evict expired rows from a live sidebar

- **WHEN** a listed eligible stash passes its deadline while a sidebar remains visible
- **THEN** its row and any stale editor, pending copy, or undo control for that stash are no longer usable
- **AND** an action from a stale row cannot recreate the stash, select a different target, or copy the expired data
- **AND** removing the row produces no expiry notice or host-page change

#### Scenario: Activity races the cutoff

- **WHEN** a stash command is evaluated against the current committed state
- **THEN** qualifying activity accepted before expiry and committed extends only that stash's deadline
- **AND** a targeted command evaluated after expiry cannot revive it
- **AND** viewing, copying, or merely restoring selection does not renew retention

#### Scenario: An empty active stash survives idle time

- **WHEN** the active stash contains zero pairs, including after clearing the final pair
- **THEN** it SHALL keep its identity, number, activity time and metadata without a scheduled expiry
- **AND** the analyst may still delete it explicitly

#### Scenario: The exemption ends

- **WHEN** a capture populates the stash or the analyst activates another stash
- **THEN** the usual pin and inactivity rules apply at the next evaluation
- **AND** a capture starts a new idle period while switching away does not renew the previous stash

### Requirement: Confirm permanent deletion of one stash

The Firefox sidebar SHALL support whole-stash deletion under [STASH-09], distinct from clearing pairs under
`CAP-07`, without host access or effects on the host page (`USE-01 §2–3, §9, §11`).

#### Scenario: Confirm deletion of an inactive stash

- **WHEN** an analyst invokes Delete stash for an inactive stash, including when it is pinned or empty
- **THEN** a keyboard-operable confirmation identifies its displayed label and pair count and states that deletion
  cannot be undone
- **AND** focus starts on Cancel, and the destructive action is distinguishable without relying on color alone
- **AND** confirming removes the stash, its pairs, and its metadata without offering undo
- **AND** the active selection and all surviving stash data and activity timestamps are unchanged by deletion

#### Scenario: Cancel deletion

- **WHEN** an analyst declines confirmation using Cancel or Escape
- **THEN** no deletion or draft discard occurs and focus returns to the initiating control or preserved editor

#### Scenario: Confirmation no longer matches committed data

- **WHEN** the target is gone, its name, pairs, pin state, or active status changed since confirmation was shown,
  or the deletion cannot commit
- **THEN** the request does not delete a stash or report success and the sidebar gives accessible feedback
- **AND** deleting a changed target requires fresh confirmation of its current state

### Requirement: Preserve one active stash when deleting

The application SHALL commit whole-stash deletion and the active selection as one change under
`STASH-09 §3` and `STASH-03 §1–2, §4–5`, without reusing previously assigned internal creation numbers
(`STASH-06 §2`).

#### Scenario: Delete the active stash

- **WHEN** the analyst confirms deletion of the active stash, whether or not other stashes remain
- **THEN** the deletion and a new empty, unnamed, unpinned active stash commit together
- **AND** the replacement has a new identity, a fallback based on the survivors, and a zero capture counter
- **AND** normal active-stash creation feedback identifies the replacement and the next valid capture targets it

#### Scenario: Remove the highest numbers

- **GIVEN** stashes 1, 2 and 3 with stash 3 active
- **WHEN** stash 2 is deleted and then stash 3 is deleted
- **THEN** the new active stash is labelled Stash 2 and the first stash retains Stash 1

#### Scenario: Reopen after a commit or interruption

- **WHEN** the sidebar reopens or Firefox restarts after deletion was attempted
- **THEN** an aborted write leaves the target and prior active selection intact
- **AND** a committed deletion remains final and the committed active pointer resolves to an existing stash

### Requirement: Remove deleted stash controls from open sidebars

Open Firefox sidebars SHALL reflect committed whole-stash deletion under `USE-01 §4–8, §11` without opening a
closed sidebar.

#### Scenario: Another sidebar has controls for the deleted stash

- **WHEN** deletion commits while another sidebar is inspecting or editing the target
- **THEN** that view removes the row and its transient controls, including pending pair undo and copy
- **AND** those controls cannot restore, copy, or mutate the deleted stash
- **AND** focus inside the removed UI returns to a surviving sidebar control and unrelated controls remain usable

### Requirement: Record only the initiating tab's authorized URL

The application SHALL associate a URL only with valid explicit creation or user edits under
`STASH-10 §1–6, §10–13`. The Firefox binding SHALL use window-scoped tab metadata and current
allowlisted host access for observed URLs under `BIND-03 §1–3, §9`.

#### Scenario: Explicit creation in one of two windows

- **GIVEN** two windows have different active tabs and the initiating tab is currently readable and authorized
- **WHEN** an analyst creates a stash from its sidebar or invokes the authorized shortcut in that window
- **THEN** the new stash stores the initiating tab's URL with source `observed`, not the other window's URL
- **AND** normalization removes URL userinfo and otherwise preserves the URL except for PLAT-02 case links
- **AND** removal of userinfo is reported without exposing it

#### Scenario: Save an investigation from a case tab

- **WHEN** the authorized URL has a path containing `/app/security/cases/<uuid>` as complete segments
- **THEN** the stash stores the URL through the UUID, excluding later path segments, query and fragment
- **AND** authorization and pair source links continue to use the full page location

#### Scenario: The sidebar cannot observe a usable URL

- **WHEN** New stash runs with no usable HTTP or HTTPS tab URL, including missing or revoked host access
- **THEN** an empty stash becomes active with no URL or source and without waiting for a permission or URL prompt
- **AND** feedback says no URL was recorded and directs the analyst to the stash URL controls
- **AND** neither granting site access later nor capturing a pair backfills the URL

#### Scenario: A legacy or automatically initialized stash has no URL

- **WHEN** a legacy stash is loaded, or an active stash is initialized by first use, capture, expiry, or deletion
- **THEN** the absence of an explicit creation URL leaves the property empty until the analyst sets it
- **AND** no tab URL or pair source is inferred as a creation URL

#### Scenario: Automatic replacement while a tab already has a URL owner

- **WHEN** deletion or expiry requires an automatic replacement while another stash owns the active tab URL
- **THEN** the application creates a fresh stash with null creation URL and source
- **AND** it leaves the existing owner untouched

### Requirement: Resolve exact URL ownership without discarding stashes

The application SHALL enforce at most one retained owner of each non-null normalized URL under
`STASH-10 §7` and `STASH-04 §4`. Creation or selection SHALL commit as one outcome with the active
selection under `STASH-03 §1, §4–5`.

#### Scenario: Creation reuses the owner instead of allocating a stash

- **WHEN** either explicit creation action observes a URL already owned by a retained stash
- **THEN** the existing stash becomes or remains the active stash without allocating a new stash or number
- **AND** feedback names the existing stash and distinguishes activation from creation
- **AND** the existing URL source, pairs, capture counter, name, and pin are unchanged

#### Scenario: Exact comparison after normalization

- **WHEN** a creation or edit attempts to claim a URL
- **THEN** differences only in userinfo do not distinguish ownership
- **AND** distinct normalized strings remain distinct, including queries and fragments outside case links
- **AND** different tabs for the same case share one owner
- **AND** absent URLs do not participate in uniqueness

#### Scenario: Existing case stashes

- **WHEN** more than one previously saved URL identifies the same case
- **THEN** explicit creation prefers the active owner, then an exact original link, then the first retained owner
- **AND** no automatic changes or resume offers resolve the ambiguity

#### Scenario: Competing claims for one URL

- **WHEN** multiple windows attempt to create or edit stashes with the same normalized non-null URL
- **THEN** only one retained stash owns that URL
- **AND** creation reuses a committed owner and conflicting edits report its label without deleting or merging stashes

#### Scenario: Ownership ends with removal or expiry

- **WHEN** a URL is cleared or its stash is deleted or expires
- **THEN** it no longer blocks a new claim and the removed stash or URL is not revived

### Requirement: Edit a stash URL explicitly

The sidebar SHALL support setting from the current tab, inline editing, and clearing under `STASH-10 §2–7, §12–13`.
URL changes SHALL preserve the stash's identity, pairs, selection, and retention activity time
(`STASH-02 §6`, `STASH-07 §3`).

#### Scenario: Set from the sidebar window's current tab

- **WHEN** the analyst chooses Set from current tab and the tab has a readable URL with current host access
- **THEN** the targeted stash gets the normalized URL with source `user`
- **AND** a credential removal notice never includes the credentials

#### Scenario: Current tab is unavailable

- **WHEN** the sidebar window's active tab is unreadable, unsupported, or lacks current host access
- **THEN** Set from current tab is unavailable with an explanation and manual entry is still available
- **AND** if the tab or access changes before an already-started action is accepted, no substitute URL is saved

#### Scenario: Validate a manual edit without site access

- **WHEN** the analyst enters a URL and presses Enter
- **THEN** a platform-parseable HTTP or HTTPS URL is saved with source `user` after credential removal
- **AND** invalid, unsupported, or already owned values produce an inline error without changing the saved URL
- **AND** any credential removal is indicated in the editor without echoing credentials
- **AND** long valid URLs have no additional length cap

#### Scenario: Change a stash URL to a case

- **WHEN** a manual or current-tab edit supplies a supported case link
- **THEN** the same case URL normalization applies before checking ownership and saving

#### Scenario: Cancel or leave the URL editor

- **WHEN** the analyst presses Escape, moves focus away, or closes the sidebar during a URL edit
- **THEN** Escape cancels, while loss of focus or closing saves a valid draft and reverts an invalid one with a notice
- **AND** when closed, the notice is available on reopening without opening the sidebar automatically
- **AND** a stale or missing target cannot be overwritten or recreated

#### Scenario: Remove a saved URL

- **WHEN** the analyst clears a stash URL
- **THEN** the saved URL and source become null and the stash view shows how to set it again
- **AND** subsequent capture, access changes, and navigation do not repopulate it

### Requirement: Show and use the saved URL from stash details

The Firefox sidebar SHALL use committed URLs under `STASH-10 §8–9, §12–13` and `USE-01 §2–3, §6–9, §11`.
Navigation and copy SHALL not depend on host access or change the current tab or host page.

#### Scenario: Inspect and copy a long URL

- **WHEN** an analyst inspects stash details at the minimum sidebar width
- **THEN** the URL appears in the details header, not the stash list summary, and can ellipsize without overflow
- **AND** keyboard copy copies the complete sanitized value with localized success or failure feedback

#### Scenario: Open a saved URL from one of two windows

- **WHEN** the analyst activates the saved URL from the sidebar using a keyboard or pointer
- **THEN** exactly one new foreground tab opens in that sidebar's window
- **AND** the existing triage tab is not navigated or replaced

#### Scenario: Refresh across windows or restart

- **WHEN** a URL is saved, changed, or removed
- **THEN** open views reflect the committed result without manual reload and reopening or restarting restores it
- **AND** actions from stale details cannot use a deleted or expired stash or disclose its URL

[STASH-09]: ../../../docs/reference/requirements.md#stash-09-deleting-a-stash

### Requirement: Keep unnamed labels distinct from custom names

For STASH-06 §2 and §5, the application SHALL preserve custom names, including duplicates, and
allocate a fresh localized fallback above all current fallback numbers when an unnamed label conflicts.
The replacement SHALL persist independently of the original creation number and stash identity.

#### Scenario: An analyst claims an existing fallback

- **WHEN** an analyst names a stash after another stash's fallback
- **THEN** the unnamed stash receives the next available fallback across the panel, offers and capture feedback
- **AND** removing the custom name does not revert the new allocation

#### Scenario: A reserved name appears during creation or restoration

- **WHEN** a new, newly unnamed or restored stash would show a label already used by a custom name
- **THEN** its fallback skips every occupied label without changing stored names or pair order

### Requirement: Preserve the creation time of each stash

Every newly allocated stash SHALL store an immutable UTC createdAt under the stash record contract.
Activity, reuse and persistence SHALL retain that value.

#### Scenario: An investigation is resumed

- **WHEN** a later creation request selects an existing URL owner
- **THEN** its creation time remains unchanged

#### Scenario: Replacement after expiry

- **WHEN** an expired active stash is replaced
- **THEN** the replacement records its own creation time

#### Scenario: Older record

- **WHEN** a saved stash has no creation time
- **THEN** its creation time remains unknown and its activity timestamp still governs expiry
