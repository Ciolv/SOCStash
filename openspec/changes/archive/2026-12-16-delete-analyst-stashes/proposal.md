<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can clear pairs from a stash but cannot remove the stash itself, and a pinned stash will never expire.
Whole-stash deletion closes the next uncovered stash lifecycle requirement, [STASH-09], using the same persisted
stash state that already supports pinning and active-stash recovery.

## What Changes

- Add a distinct, confirmed Delete stash action to each Firefox sidebar stash row, including empty and pinned rows.
- Delete only the confirmed stash and its data, with no undo. If it is active at commit time, atomically activate a
  fresh empty stash under [STASH-03] and announce the replacement through the existing creation feedback.
- Make the loss of drafts in the target explicit in the confirmation. Preserve the draft on cancel or a failed write
  while the target remains available. Keep the existing interruption rules for drafts on other stashes.
- Leave single-pair deletion, pair undo, clear-all, pinning, and idle expiry unchanged for surviving stashes.
  URL ownership, grouping, and the general pair-editor teardown gap are out of scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Confirm and durably delete an entire stash while preserving the active-stash invariant.
- `pair-editing`: Define how the whole-stash confirmation explicitly aborts a target field draft.

## Impact

- Extend the shared stash rules, Firefox dispatch, and Blazor sidebar. Reuse the current IndexedDB transaction,
  localization, and cross-view refresh mechanisms. No schema migration, new dependency, or permission is planned.
- The [coverage index][coverage], [stash contract][stash-spec], and [pair removal evidence][pair-evidence]
  document the delivered baseline. They do not establish coverage for this proposal.

[STASH-09]: ../../../../docs/reference/requirements.md#stash-09-deleting-a-stash
[STASH-03]: ../../../../docs/reference/requirements.md#stash-03-selecting-the-active-stash
[coverage]: ../../../../docs/reference/requirement-coverage.md#stash-pinning-and-idle-expiry
[stash-spec]: ../../../specs/analyst-stashes/spec.md
[pair-evidence]: ../2026-12-13-delete-and-restore-pairs/tasks.md
