<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Check Firefox extension boundaries

## Why

Type checking alone misses permission drift, broken extension resources and circular runtime imports.

## What Changes

- Verify Firefox permissions, manifest references and entry pages against the source tree.
- Check browser script dependencies and report forbidden imports and cycles.

## Capabilities

No product requirement changes. The tests protect CAP-01 and BIND-03.

## Impact

Vitest, Firefox module organization and developer documentation. No new packages or extension permissions.
