<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Keep unnamed labels distinct from custom names

For STASH-06 §2 and §5, the application SHALL preserve custom names, including duplicates, and
allocate a fresh localized fallback from the monotonic counter when an unnamed label conflicts.
The replacement SHALL persist independently of the original creation number and stash identity.

#### Scenario: An analyst claims an existing fallback

- **WHEN** an analyst names a stash after another stash's fallback
- **THEN** the unnamed stash receives the next available fallback across the panel, offers and capture feedback
- **AND** removing the custom name does not revert the new allocation

#### Scenario: A reserved name appears during creation or restoration

- **WHEN** a new, newly unnamed or restored stash would show a label already used by a custom name
- **THEN** its fallback skips every occupied label without changing stored names or pair order
