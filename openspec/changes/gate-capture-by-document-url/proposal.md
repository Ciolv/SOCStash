<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Firefox cannot express every CAP-01 pattern as an exact registration. A history change can
also keep the document ID while replacing the path or query. The current binding leaves
these entries inactive, including explicit ports.

## What Changes

Adopt the approved URL-only exception to CAP-01 and BIND-01. Allow a minimal checker on
configured hosts with current permission. Require exact URL authorization for page interaction,
capture, feedback and resume. Support entering and leaving a match without reloading.

## Capabilities

### Modified Capabilities

- `firefox-site-activation` separates permission and URL checking from capture authorization.

## Impact

Firefox activation, shortcuts, capture sessions, documentation and tests change.
The allowlist format stays compatible. No new manifest permissions are needed.
