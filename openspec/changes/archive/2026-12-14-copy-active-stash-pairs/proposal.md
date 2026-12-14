<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can already copy one captured pair, but moving a set of evidence still takes one copy and paste per pair.
Bulk copy is the next MVP slice because it removes that repetition using the verified Firefox clipboard path.

## What Changes

- Implement [USE-03] with a keyboard-operable **Copy all pairs** action in the active stash's sidebar details.
- Copy the complete committed pair set as a plain-text block, including repeated keys and multiline values.
- Reuse the [BIND-02] clipboard path and [USE-02] feedback behavior, identifying the result by pair count.
- Leave inactive stash inspection and single-pair copy intact. Exclude cross-stash copy, machine-readable export,
  query formatting, templates, grouping, and stash lifecycle changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `pair-copy`: Add active-stash bulk copy alongside the existing single-pair behavior.

## Impact

The [coverage index] records [USE-02] and the Firefox clipboard binding as delivered within their listed scope,
with whole-stash copy excluded. The [pair-copy spec] covers one pair, and [packaged Firefox evidence] verifies
that a full literal pair can be pasted from the native sidebar with an empty allowlist. The [stash panel] already
shows committed pairs in position order and has no bulk-copy control.

The change affects the Blazor stash panel, localized feedback, and tests. It reuses the panel clipboard adapter
and existing permission. No storage migration, new browser permission, or runtime dependency is needed.
Only the copy-all portions of [USE-01] and [BIND-02] are in scope.

[USE-01]: ../../../../docs/reference/requirements.md#use-01-stash-view-in-the-browser-sidebar
[USE-02]: ../../../../docs/reference/requirements.md#use-02-click-to-copy-a-key-value-pair
[USE-03]: ../../../../docs/reference/requirements.md#use-03-copy-every-pair-of-a-stash-proposed-derived
[BIND-02]: ../../../../docs/reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[coverage index]: ../../../../docs/reference/requirement-coverage.md#captured-pair-copy
[pair-copy spec]: ../../../specs/pair-copy/spec.md
[packaged Firefox evidence]: ../2026-12-14-copy-captured-pair/findings.md#packaged-keyboard-copy
[stash panel]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
