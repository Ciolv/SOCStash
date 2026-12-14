<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can already keep independent investigations and copy their evidence, but numeric stash labels are hard to
recognize when switching alerts. Optional naming closes a concrete MVP gap in [STASH-06] without requiring URL
ownership, grouping, or template support.

## What Changes

- Let analysts name, rename, and unname active or inactive stashes inline without prompting during creation.
- Preserve the existing localized fallback labels and make the creation counter durable and non-reusing.
- Use the committed display label in sidebar controls, confirmations, and both capture flows.
- Record rename activity without changing the stash identity, active selection, or captured pair order.
- Exclude expiry enforcement, pinning, stash deletion, URL ownership, shortcut creation, and grouping.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Add optional naming and make committed labels consistent across views and feedback.

## Impact

The [coverage index] records sidebar creation, switching, and restart persistence as partial coverage of
[STASH-01], [STASH-03], and [STASH-04]. The [stash spec] already requires prompt-free creation and distinct labels
for unnamed stashes. The [existing workflow] verifies switching with numeric labels at narrow width. The
[stash model] has no name or durable high-water counter, and [creation] derives the next number from surviving
rows. Rename, custom labels, and counter persistence are proposed, not delivered.

The change touches Core stash rules, the Firefox IndexedDB command path, the Blazor sidebar, capture feedback,
and localized messages. It reads existing profiles without renumbering. No new permission or runtime dependency
is planned. [STASH-07] is relevant only to recording activity, not enforcing expiry.

[STASH-01]: ../../../../docs/reference/requirements.md#stash-01-multiple-stashes-visible-at-once
[STASH-03]: ../../../../docs/reference/requirements.md#stash-03-selecting-the-active-stash
[STASH-04]: ../../../../docs/reference/requirements.md#stash-04-creating-a-stash
[STASH-06]: ../../../../docs/reference/requirements.md#stash-06-naming-a-stash
[STASH-07]: ../../../../docs/reference/requirements.md#stash-07-automatic-removal-of-temporary-stashes
[coverage index]: ../../../../docs/reference/requirement-coverage.md#selection-capture-and-analyst-stashes
[stash spec]: ../../../specs/analyst-stashes/spec.md
[existing workflow]: ../../../../tests/playwright/workflows/sidebar.spec.ts
[stash model]: ../../../../src/SOCStash.Core/Stashes/StashState.cs
[creation]: ../../../../src/SOCStash.Core/Stashes/StashCommands.cs
