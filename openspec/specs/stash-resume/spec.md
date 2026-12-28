<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Stash Resume Specification

## Purpose

Offer analysts a safe way to switch back to an investigation when they return to a known record.

## Requirements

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

#### Scenario: Return after leaving a case offer unanswered

- **WHEN** an analyst leaves a resume offer unanswered and opens Attachments or Similar cases
- **THEN** the view change withdraws the offer without starting a suppression timer
- **AND** switching away and back offers the inactive case owner again
- **AND** the active investigation does not receive a resume offer

#### Scenario: A repeated history notification follows tab activation

- **WHEN** a history notification identifies the same tab, document and exact URL as a pending or visible offer
- **THEN** the offer keeps its original deadline without a second prompt
- **AND** a different document or URL still withdraws the offer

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

### Requirement: Provide a private and temporary choice

Only the active tab's window sidebar SHALL present one non-modal keyboard-operable banner with only
the stash label, pair count and last activity under GRP-01 §5–8, §10–14. Only acceptance SHALL activate
the stash. Firefox SHALL leave the website untouched and SHALL NOT open the sidebar automatically.

#### Scenario: Accept a live offer

- **WHEN** the analyst activates the matching offer in the still authorized document
- **THEN** that stash becomes active across views and its activity time advances

#### Scenario: Dismiss or lose the page

- **WHEN** the analyst presses Escape inside the banner, 15 seconds pass, the tab switches or the document changes
- **THEN** the banner disappears without selecting the stash or extending retention

#### Scenario: Open the sidebar during an eligible event

- **WHEN** the sidebar opens within 15 seconds of a pending eligible event for that window's active tab
- **THEN** it shows the offer without taking focus
- **AND** other windows receive no details from that offer

### Requirement: Respect analyst preferences

Firefox SHALL honor local preferences and temporary tab suppression under GRP-01 §1, §8–9.

#### Scenario: Postpone a single offer

- **WHEN** the analyst chooses Not now
- **THEN** only that tab and record are suppressed for the configured 1–720 minutes, initially 10

#### Scenario: Disable and restore prompts

- **WHEN** the analyst suppresses a host or disables the feature
- **THEN** the corresponding offers stop until restored in settings
- **AND** disabling the feature detaches its observation listeners

### Requirement: Preserve eligibility across delayed delivery

Under GRP-01 §2–7 and BIND-03 §4–5, a pending event SHALL identify an eligible stash at the time
of processing. Delivery SHALL require the same eligible stash and authorized active document within
15 seconds of the event. A muted host or revoked grant SHALL invalidate pending delivery.

#### Scenario: An investigation appears after the event

- **WHEN** no investigation matched and a stash becomes eligible before the sidebar opens
- **THEN** the sidebar shows no offer for that event

#### Scenario: A different investigation takes ownership

- **WHEN** the original match is replaced during the pending interval
- **THEN** the replacement receives no offer until a new eligible event

#### Scenario: Host access is interrupted

- **WHEN** access is withdrawn and restored before the sidebar opens
- **THEN** the previous pending offer stays dismissed
