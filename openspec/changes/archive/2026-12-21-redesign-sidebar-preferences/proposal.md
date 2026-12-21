<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Site management currently follows the stashes, while several configuration forms precede captured data.
Analysts need the investigation visible immediately and settings accessible without losing the active session.

## What Changes

- Give the sidebar a compact application menu with shortcuts to templates, managed sites and Preferences.
- Group appearance, retention, resume, groups, pools, templates and site access into adaptive preference pages.
- Support local System, Light and Dark choices with System as the default.
- Establish shared green surfaces, symbolic icons, focus treatment and responsive controls across the redesign.
- Keep existing settings operations and transfer workflows, including CAP-01, STASH-07, GRP-01, GRP-03, LANG-01–04
  and TPL-01–03 in [requirements](../../../../docs/reference/requirements.md).

## Capabilities

### New Capabilities

- `sidebar-preferences`: Application navigation, adaptive settings and appearance.

### Modified Capabilities

- `firefox-site-activation`: Move managed sites from below stashes into Preferences with a direct menu shortcut.

## Impact

Firefox sidebar components, localized strings, browser appearance storage, shared presentation, navigation tests
and [coverage evidence](../../../../docs/reference/requirement-coverage.md) change. No new host permissions,
domain commands or file formats are needed. Sibling changes own workspace interactions and template management UI.
