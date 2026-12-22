<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Exact Firefox site activation

## Why

The [capture foundation spike](../2026-12-22-validate-firefox-capture-foundation/findings.md) showed that
host-wide registration can execute extension code on rejected new documents. Resolve the
`BIND-01` conflict before the first capture workflow without weakening `CAP-01`.

## What Changes

- Separate permission scope from document execution and replace broad registration fallback in `BIND-01`.
- Prove which entries support exact automatic registration on the minimum supported Firefox build.
- Evaluate document-bound dispatch for the remaining entries. Keep unproven entries inactive and explain why.
- Verify grant, activation, removal, and reconciliation with packaged synthetic fixtures.

Out of scope: capture UI and behavior, stash commands, allowlist import and export, grouping, and other browsers.
Do not narrow the `CAP-01` grammar or declare full `CAP-01` conformance with this slice.

## Capabilities

### New Capabilities

- `firefox-site-activation`: exact document activation and its permission and entry lifecycle in Firefox.

### Modified Capabilities

None.

## Impact

Affects the Firefox MV3 binding, its activation control and settings adapter, the packaged fixture tests,
and the `BIND-01` reference. This does not select or change the C# background hosting mechanism.
