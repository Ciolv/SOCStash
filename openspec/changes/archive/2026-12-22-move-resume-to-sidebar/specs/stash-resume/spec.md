<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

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
