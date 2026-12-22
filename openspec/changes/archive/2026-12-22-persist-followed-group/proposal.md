<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

GRP-04 §4 and §12–13 require the selected group to follow the investigation. The current view
temporarily masks a stale choice. It can reappear when a group fills again or an analyst
switches away and back before a sidebar refresh.

## What Changes

Remember activation changes across closed views and persist fallback selections.
Keep deliberate group browsing across ordinary reloads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-groups` keeps the effective selection after a fallback or activation cycle.

## Impact

Stash dispatch, Firefox settings projection and their tests change. Existing settings files stay compatible.
