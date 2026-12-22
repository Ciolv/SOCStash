<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Preserve the creation time of each stash

Every newly allocated stash SHALL store an immutable UTC createdAt under the stash record contract.
Activity, reuse and persistence SHALL retain that value.

#### Scenario: An investigation is resumed

- **WHEN** a later creation request selects an existing URL owner
- **THEN** its creation time remains unchanged

#### Scenario: Replacement after expiry

- **WHEN** an expired active stash is replaced
- **THEN** the replacement records its own creation time

#### Scenario: Older record

- **WHEN** a saved stash has no creation time
- **THEN** its creation time remains unknown and its activity timestamp still governs expiry
