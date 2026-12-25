<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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
