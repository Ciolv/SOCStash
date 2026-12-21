<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

The sidebar currently shows navigation, metadata and management controls before the captured fields.
The active investigation and query tools need to fit in a narrow, always-open sidebar.

## What Changes

- Put the active label and New stash beside a collapsible grouped switcher under STASH-01 and STASH-03.
- Keep one-action creation, URL reuse, inactive inspection and safe draft handling under STASH-04 and STASH-06.
- Group secondary actions behind a stash menu and keep the saved URL visible under STASH-08 through STASH-10.
- Place the LANG-04 override beside templates and adapt the workspace to available width under USE-01.
- Retain GRP-04 navigation inside the switcher and leave GRP-01 resume offers unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Active investigation workspace, grouped switcher, contextual actions and responsive layout.

## Impact

StashPanel markup, presentation state, keyboard focus, localized strings, Firefox styles and sidebar tests change.
The existing background commands, host permissions, storage, inactivity rules and deletion policy stay intact.
Settings navigation, field interactions and template content belong to their respective sibling proposals.
