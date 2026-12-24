<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Resolve structural and nearby field associations

The extension SHALL extend bounded discovery to declarative structural rules and nearby labels under
CAP-03 and CAP-04. The shipped profiles SHALL follow PLAT-02.

#### Scenario: Nearby labels and terms

- **WHEN** a visible control or link follows an unbound label directly or through one wrapper level
  or a single definition follows a term
- **THEN** the pair is eligible with its current visible value unless a stronger association applies
- **AND** unrelated controls and multiple fields in a container are never combined into a pair

#### Scenario: Matching declarative selectors

- **WHEN** a matching URL rule supplies an unambiguous visible label and value
- **THEN** that association takes precedence over built-in detection for the field
- **AND** missing or invalid matches silently fall back to ordinary detection

## ADDED Requirements

### Requirement: Capture visible Kibana fields

On authorized Kibana routes the extension SHALL resolve each unambiguous visible field and value under
PLAT-02, using the existing CAP-03 limits and CAP-04 capture path.

#### Scenario: An analyst chooses a visible field

- **WHEN** a supported Discover, Alerts or Timeline view shows a value with one identifiable visible field label
- **THEN** the pointer and keyboard paths offer the same field and current value
- **AND** choosing a value saves only that pair and uses CAP-07 feedback without changing the page

#### Scenario: Several rows share one visible header

- **WHEN** a Kibana grid links multiple values to the same visible column header
- **THEN** each value independently selects its pair using the visible header text
- **AND** clicking the shared header cannot capture an arbitrary row

#### Scenario: Summary lists contain multiple fields

- **WHEN** a Summary cell contains separate visible terms and values
- **THEN** each unambiguous pair is selectable independently and the whole list is never offered as a value

#### Scenario: The page uses virtualized rows

- **WHEN** a previously offered field or value has changed or left the viewport before capture
- **THEN** the extension does not save the stale pair

#### Scenario: Deeply nested content

- **WHEN** a matching container lies beneath application layout wrappers
- **THEN** discovery applies the depth limit from that container and shares the scan budget with generic detection

#### Scenario: Outside the supported structure

- **WHEN** the route appears only in a query parameter or the field relationship is ambiguous
- **THEN** the profile contributes no candidate and ordinary detection remains available

#### Scenario: An analyst opens alert details or Timeline without reloading

- **WHEN** an analyst chooses a highlighted field by Ctrl-click or keyboard after a same-document route change
- **THEN** the current authorized document can save the pair with its full current URL
- **AND** a stale route, replaced document or lost permission prevents the write

#### Scenario: A row action toolbar overlaps the Rule header

- **WHEN** hovering an upper row temporarily covers the Rule header with grid actions
- **THEN** the visible Rule values retain their association and remain selectable

#### Scenario: Navigation controls appear beside alert data

- **WHEN** the Detections navigation contains Views, Attacks and Alerts
- **THEN** the navigation group is absent from both highlights and the keyboard chooser

### Requirement: Preserve declared Kibana types

Under CAP-05 §5 the extension SHALL store the explicit field declaration and normalized category with
the captured value when unambiguously available in Alerts, Discover or Timeline.

#### Scenario: A field has a type marker

- **WHEN** the selected field has an associated type marker
- **THEN** capture preserves its raw declaration and normalized category alongside the displayed string

#### Scenario: Missing or ambiguous markers

- **WHEN** a marker is missing with no other declaration, or declarations conflict
- **THEN** capture records an unknown category without guessing from the field name or displayed value

#### Scenario: Expanded results and Summary lists

- **WHEN** an analyst expands a Discover or Timeline ES|QL result with typed document fields
- **THEN** each field uses its own declaration
- **AND** layout metadata on a Summary list cannot declare any field type

#### Scenario: Manual selection

- **WHEN** an analyst selects the complete displayed value of one typed Kibana field
- **THEN** manual capture preserves that field's declaration
- **AND** a partial selection does not inherit the Kibana field's type
