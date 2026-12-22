<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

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

#### Scenario: Automatic replacement while a tab already has a URL owner

- **WHEN** deletion or expiry requires an automatic replacement while another stash owns the active tab URL
- **THEN** the application creates a fresh stash with null creation URL and source
- **AND** it leaves the existing owner untouched
