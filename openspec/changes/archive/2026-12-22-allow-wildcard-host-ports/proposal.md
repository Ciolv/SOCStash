<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The shared parser supports explicit ports on named hosts but rejects the same restriction on the whole-host
wildcard. Analysts cannot configure a service on port 8443 across multiple hosts with one pattern.

## What Changes

- Accept a decimal port after a whole-host wildcard for CAP-01 §3–5 and GRP-02 §1.
- Preserve the restriction in saved patterns and enforce it when checking URLs and deriving stash membership.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `firefox-site-activation` covers the shared pattern syntax and the boundary of the Firefox host grant.

## Impact

The shared TypeScript pattern parser serves site entry, file imports and groups.
No new permission type, storage migration or change to bare host shorthand is needed.
