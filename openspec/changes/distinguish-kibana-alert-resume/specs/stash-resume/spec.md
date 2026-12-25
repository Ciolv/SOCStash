<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## MODIFIED Requirements

### Requirement: Offer the eligible investigation

On tab activation or top-level document commit Firefox SHALL offer only a retained inactive stash
matching the authorized record under GRP-01 §2–4 and BIND-03 §1–6, §9.
An ambiguous key SHALL yield no offer. For supported Kibana Alerts flyouts, PLAT-02 SHALL further
distinguish records by index and document ID for both offers and GRP-01 §9 suppression.

For supported Kibana cases the key SHALL include the origin and full path through the case UUID.
Ignore subpaths, queries and fragments.

#### Scenario: Return through another case tab

- **WHEN** an analyst activates an authorized Attachments tab for a case saved on Activity
- **THEN** the same inactive owner is eligible for an offer and temporary suppression
- **AND** different origins, base paths, spaces or UUIDs cannot match it

#### Scenario: Another session on the same record

- **WHEN** a generic authorized document differs only in scheme, port, host case or non-identifying query parameters
- **THEN** a unique inactive match with a distinguishing path or fragment is eligible

#### Scenario: Excluded source

- **WHEN** the URL is unavailable, the change is same-document or a self-opened tab has no different committed URL
- **THEN** no new offer appears

#### Scenario: Alerts on the same page

- **WHEN** an analyst returns to an authorized Alerts flyout with one recognized document
- **THEN** only an investigation for the same document, index, host, path and fragment can be offered
- **AND** different filters do not distinguish two views of the same record
- **AND** the analyst must still accept the offer to switch

#### Scenario: List and unsupported flyouts

- **WHEN** the Alerts list has no flyout
- **THEN** it cannot match an alert detail and ordinary matching applies between lists
- **AND** an ambiguous, malformed or unsupported flyout yields no offer

#### Scenario: Two stashes own different filtered URLs for one alert

- **WHEN** two retained stashes have distinct creation URLs for the same alert identity
- **THEN** neither receives an offer, even when one URL matches exactly

#### Scenario: Postpone one alert

- **WHEN** the analyst chooses Not now for one alert
- **THEN** another eligible alert in the same tab can still be offered
- **AND** reopening the postponed alert with different filters respects the original deadline

#### Scenario: Alert changes with an outstanding offer

- **WHEN** a history change replaces the current alert while an offer is pending or visible
- **THEN** the old offer is withdrawn and its acceptance cannot activate any stash
- **AND** opening a different flyout in place does not trigger a new offer
