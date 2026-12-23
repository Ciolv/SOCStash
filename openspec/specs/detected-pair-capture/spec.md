<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Detected Pair Capture Specification

## Purpose

Let analysts capture explicitly associated visible fields without retyping their labels.

## Requirements

### Requirement: Detect explicitly associated visible pairs

On authorized top-level documents the extension SHALL discover eligible explicit associations under
`CAP-03 §3–5, §7, §10–12` within this slice, without inferring keys from attributes or proximity.

#### Scenario: Explicit page association

- **WHEN** a visible nonempty value has a uniquely resolved `label[for]`, enclosing label, or `aria-labelledby`
- **THEN** the candidate uses the associated visible label and current displayed value
- **AND** association precedence follows `CAP-03 §4` and one candidate represents one pair
- **AND** internal spaces in the visible label are preserved for detected capture

#### Scenario: Ambiguous or unsupported association

- **WHEN** an association is ambiguous, has no usable visible label, or is outside this slice
- **THEN** no candidate is offered for that association and the page remains usable

### Requirement: Present bounded read-only highlights

The extension SHALL provide extension-owned highlights under `CAP-03 §1–2, §6, §9, §13, §15` for this slice.

#### Scenario: Modifier and changing viewport

- **WHEN** the analyst holds the capture modifier without starting a selection
- **THEN** eligible pairs in the viewport are highlighted and the page is not mutated or scrolled
- **AND** updates and geometry follow the referenced limits, and releasing the modifier removes highlights

#### Scenario: Authorization ends

- **WHEN** access is absent, revoked, or the document is no longer authorized
- **THEN** detection, overlays, and pending capture are stopped without requiring a reload

#### Scenario: Light and dark investigation pages

- **WHEN** an analyst holds Ctrl on a page with eligible pairs
- **THEN** rounded green outlines with a contrasting edge identify targets without covering their contents
- **AND** pointer gestures reach the page beneath the outlines

#### Scenario: Forced colors

- **WHEN** the system forces a color palette
- **THEN** outlines use system colors and retain a visible boundary around eligible targets

### Requirement: Capture one selected candidate

The application SHALL capture the selected pair under `CAP-04 §1–10` for this slice and provide a keyboard
alternative that does not require pointer use or change the host page.

#### Scenario: Open the keyboard chooser

- **WHEN** an analyst presses Ctrl+Shift+Space on an enabled page with eligible fields
- **THEN** the application SHALL focus the first candidate and allow Tab to navigate and Enter to capture
- **AND** Escape closes the chooser and restores the previous focus
- **AND** the application SHALL leave Ctrl+Shift+Y available to Firefox

#### Scenario: Dismiss the chooser without capturing

- **WHEN** an analyst clicks the page outside the chooser
- **THEN** the chooser SHALL close without saving a pair or interrupting the page click
- **AND** clicking the chooser heading instead SHALL leave it open and Escape SHALL still dismiss it

#### Scenario: Readable keyboard chooser

- **WHEN** the keyboard chooser opens
- **THEN** it SHALL use the capture prompt's color scheme, a visible heading and full-width candidate buttons
- **AND** field names stand out from values and long entries wrap within the scrollable panel
- **AND** keyboard focus remains visible in light, dark and forced colors

#### Scenario: Consistent capture appearance

- **WHEN** an analyst chooses Light or Dark in SOCStash Preferences
- **THEN** the chooser, capture prompt, field outlines and feedback SHALL use that choice over page and browser colors
- **AND** changing the preference updates open capture controls without losing the current selection or draft
- **AND** System follows the browser's preferred color scheme even on a page with its own fixed theme

#### Scenario: Pointer or keyboard capture

- **WHEN** an analyst chooses an eligible candidate with the modifier held, or uses the keyboard alternative
- **THEN** exactly that pair is saved to the stash active at the ordered commit point without a key prompt
- **AND** feedback identifies the key, value, and committed stash without moving focus into the sidebar
- **AND** the capture is recorded as a click capture with applicable provenance and declared type metadata

#### Scenario: Selection takes precedence

- **WHEN** an analyst makes a selection gesture over a candidate
- **THEN** the existing manual selection path remains available and no candidate click capture is performed

#### Scenario: Duplicate, invalid, oversized, or unconfirmed capture

- **WHEN** the candidate is a duplicate, cannot be validly saved, exceeds the value limit, or its write fails
- **THEN** nothing is silently truncated or falsely reported as saved
- **AND** feedback distinguishes the result and duplicates are scoped to the destination stash

#### Scenario: Page interaction remains intact

- **WHEN** the modifier is not held or an ordinary page gesture occurs
- **THEN** the extension does not capture, navigate, click, scroll, or change page-owned content

### Requirement: Resolve structural and nearby field associations

The extension SHALL extend bounded discovery to declarative structural rules and nearby labels under
CAP-03 and CAP-04. The shipped profile list SHALL be empty for MVP.

#### Scenario: Nearby labels and terms

- **WHEN** a visible control or link follows an unbound label directly or through one wrapper level
  or a single definition follows a term
- **THEN** the pair is eligible with its current visible value unless a stronger association applies
- **AND** unrelated controls and multiple fields in a container are never combined into a pair

#### Scenario: Matching declarative selectors

- **WHEN** a matching URL rule supplies an unambiguous visible label and value
- **THEN** that association takes precedence over built-in detection for the field
- **AND** missing or invalid matches silently fall back to ordinary detection

### Requirement: Capture explicitly labelled result cells

Discovery SHALL honor unambiguous HTML table associations for visible cells under CAP-03 and CAP-04.

#### Scenario: Explicitly identified or scoped header

- **WHEN** a result cell explicitly names one header in its table or has one applicable row or column scope
- **THEN** the visible header and the current cell text form one candidate, including a linked value
- **AND** choosing it captures only that cell without navigating

#### Scenario: Missing or ambiguous association

- **WHEN** a table lacks an explicit association, has conflicting axes or assigns a header to several values
- **THEN** table detection offers no candidate for that ambiguous relationship
- **AND** a missing or ambiguous headers reference never falls back to a positional guess

### Requirement: Separate visible captions from nested values

Under CAP-03 §3–5 and CAP-04 §3, candidate keys SHALL exclude nested controls and hidden caption text.

#### Scenario: Nested field with a visible caption

- **WHEN** a label contains visible caption text and a control with multiple options or a displayed result
- **THEN** the key uses only the caption while the value comes from the current control

#### Scenario: Invisible caption

- **WHEN** excluding controls and hidden or fully transparent text leaves the caption empty
- **THEN** detection offers no candidate for that label

### Requirement: Resolve visible fields inside open shadow trees

Discovery SHALL include open shadow trees within the same CAP-03 scan limits and document permissions.

#### Scenario: Root-local labels

- **WHEN** a page and an open shadow tree reuse the same label ID
- **THEN** the shadow field uses its own visible label and current value for CAP-04 capture
- **AND** hidden hosts, closed roots and extension surfaces contribute no candidates

#### Scenario: Field changes during highlighting

- **WHEN** the contents of a discovered open root change while Ctrl is held
- **THEN** highlights refresh and stop with the existing document listeners

### Requirement: Respect clipping during detection and capture

Under CAP-03 §7 and CAP-04 §1 the extension SHALL reject a pair if an ancestor fully clips either end.

#### Scenario: Hidden label or field

- **WHEN** the label or value lies entirely outside the visible area of an overflow container
- **THEN** the pair has no highlight and cannot be captured through the pointer or keyboard

#### Scenario: Partly visible pair

- **WHEN** scrolling exposes part of both elements of an otherwise eligible pair
- **THEN** the pair becomes eligible for detection and capture
