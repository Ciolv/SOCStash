<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst Stashes Spec Delta

## MODIFIED Requirements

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
- **THEN** a distinct, empty, unnamed, unpinned stash with a zero capture counter becomes active without a dialog
- **AND** a brief confirmation identifies it by its displayed label
- **AND** an unexpired prior stash remains reachable and its contents are unchanged

#### Scenario: An expired stash was active

- **GIVEN** the persisted active stash has expired, even if another retained stash exists
- **WHEN** the extension next evaluates stash state without an explicit request that reuses a URL owner
- **THEN** it commits the removal and a fresh empty active stash together
- **AND** the replacement has a new identity and number rather than selecting another existing stash
- **AND** the next valid manual or detected capture can save into the replacement without sidebar interaction
- **AND** normal active-stash creation feedback identifies the replacement without announcing expiry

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

## ADDED Requirements

### Requirement: Record only the initiating tab's authorized URL

The application SHALL associate a URL only with valid explicit creation or user edits under
`STASH-10 §1–6, §10–13`. The Firefox binding SHALL use window-scoped tab metadata and current
allowlisted host access for observed URLs under `BIND-03 §1–3, §9`.

#### Scenario: Explicit creation in one of two windows

- **GIVEN** two windows have different active tabs and the initiating tab is currently readable and authorized
- **WHEN** an analyst creates a stash from its sidebar or invokes the authorized shortcut in that window
- **THEN** the new stash stores the initiating tab's URL with source `observed`, not the other window's URL
- **AND** normalization removes URL userinfo without rewriting scheme, host, port, path, query, or fragment
- **AND** removal of userinfo is reported without exposing it

#### Scenario: The sidebar cannot observe a usable URL

- **WHEN** New stash runs with no usable HTTP or HTTPS tab URL, including missing or revoked host access
- **THEN** an empty stash becomes active with no URL or source and without waiting for a permission or URL prompt
- **AND** feedback says no URL was recorded and directs the analyst to the stash URL controls
- **AND** neither granting site access later nor capturing a pair backfills the URL

#### Scenario: A legacy or automatically initialized stash has no URL

- **WHEN** a legacy stash is loaded, or an active stash is initialized by first use, capture, expiry, or deletion
- **THEN** the absence of an explicit creation URL leaves the property empty until the analyst sets it
- **AND** no tab URL or pair source is inferred as a creation URL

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
- **AND** distinct query strings or fragments remain distinct, as do other differences in the normalized string
- **AND** absent URLs do not participate in uniqueness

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
- **AND** long valid URLs are never truncated for validation or storage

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
