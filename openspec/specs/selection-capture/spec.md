<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Selection Capture Specification

## Purpose

Let analysts deliberately label and save ordinary rendered page text without opening the sidebar.

## Requirements

### Requirement: Selection capture respects site activation

The Firefox binding SHALL offer selection capture only in currently authorized top-level documents under
the existing Firefox site activation contract
(`CAP-01 §1, §5–6, §13–14`, `BIND-01 §3–9`).

#### Scenario: Authorization is absent or withdrawn

- **WHEN** a document is unsupported, denied, removed, or revoked
- **THEN** it cannot start a capture or submit an uncommitted draft
- **AND** an existing capture prompt on a now-unauthorized document is dismissed without opening the sidebar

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

### Requirement: Preserve live selected field content

Manual capture SHALL use selected live text and record its declared type under CAP-02 and CAP-05.

#### Scenario: Focused text control

- **WHEN** an analyst invokes manual capture on a selection within a text field
- **THEN** only the selected substring is offered, the key is blank and the value retains internal whitespace
- **AND** saving records any declared type without converting the value

#### Scenario: Mixed selection

- **WHEN** selected text surrounds a visible text control
- **THEN** its current content appears once in reading order in the single prompted value
- **AND** passwords, file inputs and hidden fields contribute no value

#### Scenario: Missing declaration

- **WHEN** the selection has no single declared type
- **THEN** the type category is unknown and the value remains a string

### Requirement: Readable selection capture prompt

Both CAP-02 gestures SHALL open the same branded prompt with a single-line preview, a focused labeled field,
a distinct Save action and a keyboard-accessible Cancel action.

#### Scenario: Light and dark surfaces

- **WHEN** an analyst captures text with Ctrl selection or Ctrl+Shift+X
- **THEN** the prompt follows the SOCStash appearance preference and keeps focus visible
- **AND** forced colors preserve control boundaries

#### Scenario: Limited space

- **WHEN** a long selection ends near the viewport edge or inline feedback appears
- **THEN** the preview truncates for display and the actions remain reachable within the viewport
- **AND** prompt styles do not change the underlying page

### Requirement: Preserve a deliberate manual draft

Firefox SHALL preserve the full selection under CAP-02 §1–6 and recover an unsent draft only
after renewed document authorization under CAP-01 §13–14.

#### Scenario: Selection across ranges

- **WHEN** a selection includes multiple ranges with live controls
- **THEN** a single prompt combines their text in document order without inserting unselected content

#### Scenario: Modifier drag in a text control

- **WHEN** the analyst starts a drag in a text field with Ctrl held and selects a substring
- **THEN** the prompt offers the selected live text even if the document selection is collapsed

#### Scenario: Brief background interruption

- **WHEN** an unsent prompt loses its background connection
- **THEN** the prompt closes and can return with the same draft after authorization within five seconds
- **AND** withdrawal of access, another disconnect or intervening user input discards recovery
- **AND** a pending save is never replayed

### Requirement: Select text in accessible shadow trees

Under CAP-02 the extension SHALL support manual selections exposed inside open shadow trees.

#### Scenario: Focused control in an open tree

- **WHEN** a selected text field lives in nested open roots
- **THEN** the prompt uses its selected live substring and declaration
- **AND** cancellation returns focus to the field

#### Scenario: Inaccessible selection

- **WHEN** a range is under a closed root or the selected field is a password
- **THEN** no manual capture prompt opens

### Requirement: Preserve block boundaries in mixed selections

Under CAP-02 §2–4 a mixed range SHALL retain line breaks between selected blocks alongside live field values.

#### Scenario: Text and controls on separate lines

- **WHEN** a single selection spans adjacent rendered blocks containing text and live controls
- **THEN** the saved value separates those blocks with newlines and keeps inline content together
- **AND** internal spaces, explicit breaks and live multiline values survive
