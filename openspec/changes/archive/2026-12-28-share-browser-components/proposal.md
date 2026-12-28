<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Share browser components

## Why

Sidebar controls that only take parameters and callbacks currently require a Firefox application reference.
Existing dependency checks also allow cycles between the Core slices.

## What Changes

- Extract reusable controls into a Razor class library.
- Check browser boundaries and the direction of Core slice dependencies.

## Capabilities

No behavior changes. Existing USE-01 and PREF-01 coverage remains unchanged.

## Impact

Firefox consumes the library and continues to own browser integration and static assets.
Architecture tests and the .NET dependency inventory change with the project graph.
