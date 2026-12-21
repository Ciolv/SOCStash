<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The implemented TPL-01 to TPL-03 workflows place the whole eligible library above inline settings.
Hundreds of actions would push the investigation data far beyond a normal Firefox sidebar.

## What Changes

- Revise TPL-01 §4 and TPL-02 §2 to bound the workspace list after applying eligibility.
- Show three frequently copied templates and up to ten local name search results.
- Keep the language control beside the heading and let the section scroll with the investigation.
- Move the searchable full source library and transfer workflows into Preferences.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `query-templates` adds compact discovery and dedicated management views.

## Impact

On `feat/sidebar-redesign`, update TemplatePanel, sidebar integration, localized labels, styles,
requirements, bUnit and browser tests. Retain the existing adapters, permission model and source format.
