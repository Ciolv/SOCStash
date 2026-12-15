<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Analyst stashes delta

## ADDED Requirements

### Requirement: Create a stash from authorized page content

The Firefox binding SHALL support keyboard creation under `STASH-05 §1–5, §7`, using the creation contract
in `STASH-04 §1–7` for the delivered scope. It SHALL open the sidebar in the initiating window
before checking activation, and SHALL create only after verifying the initiating page under `CAP-01`.
The deferred URL ownership exception in `STASH-10 §7` is not part of this slice.

#### Scenario: Create from a page with the sidebar closed

- **GIVEN** keyboard focus is inside a page input on an active configured site and the sidebar is closed
- **WHEN** the analyst invokes the new-stash shortcut
- **THEN** the sidebar opens in that window and shows a distinct new stash as active
- **AND** keyboard input continues to go to the same page input
- **AND** a localized, non-modal confirmation identifies the new stash by its displayed label and says it is active
- **AND** the prior unexpired stash is preserved and the next valid capture goes into the new stash

#### Scenario: Create with the sidebar already open

- **WHEN** the analyst invokes the shortcut from an active configured page while its sidebar is already open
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

- **WHEN** the authorized create operation fails to write the new stash
- **THEN** no new stash or active pointer is committed by that creation
- **AND** the analyst gets an accessible error rather than confirmation or an automatic retry

### Requirement: Report an unavailable new-stash shortcut

The Firefox binding SHALL report shortcut unavailability under `STASH-05 §6` without disabling the
sidebar creation action or opening a closed sidebar to display the notice.

#### Scenario: Firefox refuses or drops the shortcut

- **WHEN** the extension detects that Firefox has not registered a usable binding for the command
- **THEN** the analyst is informed once for that period of unavailability
- **AND** sidebar New stash remains usable even with no configured site

## MODIFIED Requirements

### Requirement: Native sidebar reflects committed state

The Firefox sidebar SHALL allow inspection, creation, activation, renaming, pinning, removal, and pair copy without
reading the current page or owning stash state. It SHALL remain user-controlled and reflect the same committed
stash state in every window (`USE-01 §1–9, §11–14`, `STASH-01 §3, §5`, `STASH-03 §7`,
`BIND-02 §1–6, §9–10` within this slice). The new-stash shortcut under `STASH-05 §4` is an explicit
request to open the sidebar even when the current site is inactive.

#### Scenario: Inspect and switch stashes without host access

- **WHEN** an analyst opens the sidebar on a site without access or with an empty allowlist
- **THEN** the flat stash list shows each stash's display label, pair count, last activity, and a visible and accessible
  active indicator, with pinned stashes first and the existing recency order within each set
- **AND** one action, available by keyboard, selects any listed stash
- **AND** Stashes is the first sidebar section, with the creation control grouped with its heading
- **AND** each stash's label and metadata are grouped in one row
- **AND** the active stash's own row shows either a clear empty state or numbered, selectable pairs in stored order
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
- **AND** the previous stash retains its summary but no longer shows its contents
- **AND** the keyboard focus indicator remains distinct from the active indicator

#### Scenario: Copy from visible stash details without host access

- **WHEN** an analyst copies a visible pair while inspecting an active or inactive stash with an empty allowlist
- **THEN** the sidebar supports pair copy without requesting host access or changing the active stash
