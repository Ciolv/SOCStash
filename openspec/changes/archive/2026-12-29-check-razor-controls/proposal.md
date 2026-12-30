<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Check Razor control contracts

## Why

The current wrapper check can miss new markup and cannot verify control names or button ownership.
Use the Razor compiler to prevent regressions in the USE-01 and CAP-07 conventions.

## What Changes

Check control ownership, accessible names, localization and modal dismissal contracts in architecture tests.
Keep visual comparisons and browser interaction checks in Firefox.

## Capabilities

No product requirement changes.

## Impact

Test tooling and developer guidance for Common and Firefox Razor components.
