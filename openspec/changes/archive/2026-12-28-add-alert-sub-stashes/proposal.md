<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts investigating several alerts in one case cannot reliably match captured values to their hosts.
Sharing a field across alerts should preserve evidence provenance and allow a correction specific to one alert.

## What Changes

- Organize a stash into ordered sections linked to verified alerts or created by hand.
- Link equivalent captures by default and support deliberate independent copies, moves and Undo.
- **BREAKING** Replace the alert names editor with captured rule names. No migration of test data is required.
- Add grouped copying, contextual pickers and live name references without changing template scope.

## Capabilities

### New Capabilities

- `sub-stashes`: Section lifecycle, sharing, routing, evidence provenance, presentation and reuse.

### Modified Capabilities

- `capture-insights`: Replace the STAT-04 editor and separate grouping preferences from STAT-05.
- `detected-pair-capture`: Restrict case alert attribution to verified captured evidence.
- `stash-notebook`: Extend WF-01 with bound section names and live name lists.
- `pair-removal`: Offer structural choices during CAP-07 clearing.

## Impact

Changes affect Core stash commands and reports, common controls, Firefox capture adapters, persistence,
localization and analyst documentation. Existing URL authorization and STASH-02 isolation still apply.
