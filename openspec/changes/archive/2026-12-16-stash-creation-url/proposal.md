<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can preserve captured values across interruptions but cannot return to the investigation page from its stash.
[STASH-10] is the next uncovered stash lifecycle feature after whole-stash deletion and provides the URL that later
grouping and resume features depend on.

## What Changes

- Associate a stash with an investigation URL on explicit creation when Firefox can read the initiating tab with
  current site access. Keep creation available without a URL and show how to set it later.
- Apply the exact ownership exception to New stash and the new-stash shortcut. An existing owner becomes active
  without allocating a new stash, and feedback identifies it. Keep the shortcut's existing activation checks.
- Let analysts set the URL from their window's current tab, edit it inline, or remove it. Reject conflicting ownership,
  strip credentials, and preserve the identity of hash-routed investigations.
- Show the URL in stash details with keyboard-operable actions to copy it in full or open it in a new foreground tab.
- Leave URL grouping, automatic resume offers, background tab observation for those offers, and the general
  pair-editor teardown gap out of scope. Do not change capture or backfill legacy stashes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Persist and manage creation URLs and apply exact URL ownership to both explicit creation actions.

## Impact

- Extend shared stash commands, the Firefox background and sidebar adapters, and the localized Blazor stash view.
  Use the existing IndexedDB transaction and live refresh. No new permission, dependency, or database upgrade.
- The [coverage index], [stash contract], and [shortcut evidence] establish that creation, retention, and deletion
  are delivered, but stash-level URL ownership and reuse are not. This proposal does not claim delivery.

[STASH-10]: ../../../../docs/reference/requirements.md#stash-10-creation-url-as-a-stash-property
[coverage index]: ../../../../docs/reference/requirement-coverage.md#new-stash-keyboard-shortcut
[stash contract]: ../../../specs/analyst-stashes/spec.md
[shortcut evidence]: ../2026-12-15-create-stash-by-shortcut/findings.md
