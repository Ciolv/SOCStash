<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Consistent Firefox site activation

## Why

The managed sites importer expands a host into two patterns. The add form saves only explicit patterns
and leaves access to a second operation. Restoring a permission elsewhere misses existing documents.
See CAP-01 §3–8 and BIND-01 §3–11.

## What Changes

- Share input validation and path plus query matching across site consumers.
- Request both shorthand origins together in the sidebar and keep explicit, unsupported patterns inactive.
- Reconcile actual script configuration and reactivate eligible open documents on restored access.

## Capabilities

### Modified Capabilities

- `firefox-site-activation` covers shorthand, precise matching and restored grants.

## Impact

Firefox activation adapters, sidebar controls, tests and user documentation change. No new permissions.
