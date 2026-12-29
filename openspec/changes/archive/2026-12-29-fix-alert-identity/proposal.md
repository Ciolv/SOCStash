<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Verify alert identity across Kibana flyouts

## Why

Kibana quotes some alert IDs in the route. Rejecting that representation sends new fields to the
parent and loses the second association for an existing field.

## What Changes

- Recognize both observed spellings of a single alert and verify visible metadata against its route.
- Preserve shared evidence and keep alert identification separate from field recommendations and usage counts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `capture-insights` clarifies STAT-04 alert identity, statistics and voluntary capture.

## Impact

Core resolves Kibana flyout identity for capture and resume. Update the capture assistance guide,
Core tests and Firefox workflow fixtures. No new permissions or storage format.
