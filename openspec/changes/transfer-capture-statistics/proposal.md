<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Item 36 lets analysts move rolling usage history to another installation with an explicit replacement.

## What Changes

- Transfer counts independently or in a complete preference file. Keep collection on by default for groups.
- Limit location references in statistics to UUIDs. Retain field, template and alert names.
- Require review and replace all history on confirmation. Preserve opt-outs and group policies.

## Capabilities

### New Capabilities

- `statistics-transfer`: versioned STAT-06 files and PREF-01 integration.

## Impact

Core validates and maps histories. Firefox coordinates file and storage operations and accessible review.
Update schemas, reference, guides and tests. No network service or new permissions.
