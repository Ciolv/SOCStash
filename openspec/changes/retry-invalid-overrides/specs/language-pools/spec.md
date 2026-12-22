<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Retry failed override cleanup after reopening

When local storage is available Firefox SHALL remember failed override clears across sidebar sessions under LANG-04 §5.

#### Scenario: The language becomes eligible after a failed clear

- **WHEN** a sidebar reopens after a failed clear and the pool contains the old language again
- **THEN** the stale override remains ineffective and cleanup is retried

#### Scenario: An override changes before retry

- **WHEN** the current override differs from the failed value and is eligible
- **THEN** the new choice is retained
