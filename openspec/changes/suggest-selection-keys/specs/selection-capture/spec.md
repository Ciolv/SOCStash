<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Explicit selection opens one manual prompt

The extension SHALL provide an extension-owned selection-anchored prompt for deliberate capture of ordinary
rendered text under `CAP-02 §1–8, §11` and the keyboard alternate in `CAP-02`.

#### Scenario: Deliberate selection spans rendered text elements

- **WHEN** an analyst starts a selection with Ctrl held, or presses Ctrl+Shift+X on a live selection
- **THEN** one prompt shows a single-line preview of the entire selection, truncated for display as needed
- **AND** the analyst supplies the key without a prefilled value
- **AND** releasing the modifier before finishing the gesture does not cancel capture

#### Scenario: Ordinary or blank selection

- **WHEN** a gesture starts without the capture modifier and no keyboard capture is invoked, or the selected
  text trims to empty
- **THEN** no capture prompt opens and nothing is saved

#### Scenario: Invalid or dismissed draft

- **WHEN** the trimmed value exceeds the `CAP-02 §5` limit or the key fails `CAP-02 §7`
- **THEN** the prompt stays open with inline feedback and saving is blocked without truncating the value
- **AND** Escape with no list open or outside dismissal discards the draft with no write and returns focus appropriately

#### Scenario: Key with internal spaces

- **WHEN** an analyst enters a valid field name with internal spaces
- **THEN** the name is accepted and saved with internal spaces preserved after trimming

#### Scenario: Explicit grouped key suggestions

- **WHEN** an analyst types a nonempty prefix in an authorized document in the active stash’s configured group
- **THEN** the prompt SHALL offer at most ten distinct matching field names from retained stashes in that group
- **AND** these suggestions SHALL NOT expose stash values or be readable by the host document
- **AND** pointer selection or arrows followed by Enter SHALL insert a key without saving it
- **AND** Enter with no highlighted suggestion SHALL save the typed key

#### Scenario: Unavailable suggestions

- **WHEN** a lookup fails, becomes stale or loses its matching group
- **THEN** the prompt SHALL NOT offer its results and free entry remains available while authorized

### Requirement: Save targets the active stash at action time

When Enter saves a valid name with no highlighted suggestion, the application SHALL append at most one pair
to the stash active at commit. Apply `CAP-02 §4, §7, §9–10, §12` to ordering and metadata
for this plain-text slice, without deriving a field name or type from the page.

#### Scenario: Active stash changes while the prompt is open

- **WHEN** A was active when the prompt opened but activation of B completes before the save is applied
- **THEN** only B receives the pair, with the original selection's internal whitespace intact
- **AND** the page confirms the committed destination using B's displayed label, even with the sidebar closed

#### Scenario: Duplicate in the destination

- **WHEN** the same normalized key and value already exist in the active stash
- **THEN** no new pair is added and the page reports the duplicate
- **AND** a repeated key with a different value and an identical pair in another stash do not block capture

#### Scenario: Save cannot be confirmed

- **WHEN** storage fails or the command result is interrupted
- **THEN** the page does not claim success or automatically replay the capture
- **AND** any committed pair remains available in the stash view
