<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can capture, edit, and remove pairs, but they still have to select and copy text manually to reuse a
captured pair in a query. Single-pair copy is the next MVP slice because it closes that loop without requiring
query templates, language pools, grouping, or expiry.

## What Changes

- Implement [USE-02] with the relevant [USE-01] sidebar interactions and [BIND-02] clipboard binding.
- Copy one visible pair as plain text using its committed key and value. Verify the [CAP-05] non-interpretation
  behavior needed by this slice without expanding it into capture fidelity or declared-type backfill.
- Preserve the existing [CAP-06] edit gesture, native selection and copy, and [CAP-07] removal controls.
  Keep click-to-copy on the key and value with a fixed delay, without adding a copy button.
  Document the system timing mismatch in the [Firefox findings](findings.md).
- Exclude whole-stash copy, query formatting, templates, and unrelated stash lifecycle work.

## Capabilities

### New Capabilities

- `pair-copy`: Explicit clipboard copy of a single committed pair with feedback and no stash mutation.

### Modified Capabilities

- `analyst-stashes`: Make pair copy available in visible stash details without host access or stash activation.

## Impact

The [coverage index] records sidebar, capture, editing, and removal as delivered in slices and marks the original
Firefox clipboard binding as not implemented. The [stash commands] keep distinct captures as ordered string pairs
and suppress exact duplicates per stash. The [shared tests] verify internal tabs and newlines and stash-local
duplicate handling. Before this change, the [sidebar] handled focus and editing but lacked pair copy, and the
[Firefox manifest] did not request clipboard write permission.

The change affects the Blazor stash panel, its browser adapter, localized messages, and the Firefox manifest.
No storage migration or new runtime dependency is expected.

[USE-02]: ../../../../docs/reference/requirements.md#use-02-click-to-copy-a-key-value-pair
[USE-01]: ../../../../docs/reference/requirements.md#use-01-stash-view-in-the-browser-sidebar
[BIND-02]: ../../../../docs/reference/requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[CAP-05]: ../../../../docs/reference/requirements.md#cap-05-accumulation-and-non-interpretation
[CAP-06]: ../../../../docs/reference/requirements.md#cap-06-edit-a-key-or-value
[CAP-07]: ../../../../docs/reference/requirements.md#cap-07-delete-pairs-clear-a-stash-and-deletion-toasts
[coverage index]: ../../../../docs/reference/requirement-coverage.md
[stash commands]: ../../../../src/SOCStash.Core/Stashes/StashCommands.cs
[shared tests]: ../../../../tests/SOCStash.Core.Tests/Stashes/StashCommandsTests.cs
[sidebar]: ../../../../src/SOCStash.Firefox/Stashes/StashPanel.razor
[Firefox manifest]: ../../../../src/SOCStash.Firefox/wwwroot/manifest.json
