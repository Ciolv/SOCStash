<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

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
