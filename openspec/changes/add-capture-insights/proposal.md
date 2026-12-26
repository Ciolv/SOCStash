<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Capture insights

## Why

Analysts revisit the same fields and templates across investigations. Learning the field names within a URL group
can reduce repetition while keeping field values out of the usage history.

## What Changes

Count grouped captures and template uses locally, highlight likely fields and suggest eligible templates.
Track visible alert names and collect visible fields for the active record with per-group controls.
Give Capture assistance its own preference page and edit field overrides and alert names as individual items.

## Capabilities

### New Capabilities

- `capture-insights` covers STAT-01 through STAT-05 in docs/reference/capture-statistics.md.

### Modified Capabilities

- `query-templates` uses group usage and fillability for eligible recommendations.

## Impact

Extends the Core stash transaction and template library, Firefox background, page overlays and sidebar.
