<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Analysts can retain and group investigations but cannot yet choose the query language used to start a new
template. Shared pools let multiple URL groups use the same local language choices.

## What Changes

- Manage registered language sets, defaults and assignment by stable ID under LANG-01 through LANG-03.
- Review pool conflicts when merging group settings.
- Derive a live language for each stash, with an explicit override and reset under LANG-04.
- Expose the effective language separately from the membership used by the dependent template feature.

## Capabilities

### New Capabilities

- `language-pools` covers the registry, pool lifecycle, group settings and stash language.

### Modified Capabilities

None.

## Impact

Extends local group settings, IndexedDB stash records, sidebar controls and the shared Core model.
The template editor, template filtering and query rendering belong to the separate templates change.
