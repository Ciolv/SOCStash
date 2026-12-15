<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can name, switch between, and reopen investigation stashes, but cannot distinguish the ones they
want to keep from temporary work that should age out. Pinning and idle expiry are mutually dependent MVP
requirements, and retention is a prerequisite for query templates (`STASH-07`, `STASH-08`, `TPL-01`).

## What Changes

- Let analysts pin and unpin any listed stash without switching the active investigation. Show the
  committed pin state and put pinned stashes first in the existing flat list (`STASH-01 §3, §5`, `STASH-08`).
- Add one extension-wide idle duration setting. Enforce retention before exposing or using stash state
  and replace an expired active stash with a new empty active stash (`STASH-07`, `STASH-03 §2`).
- **BREAKING**: Existing stashes have no pin state. They enter retention as unpinned and are eligible for
  permanent removal based on their existing activity timestamps, not the upgrade time (`STASH-07 §1, §6, §11`).
- Keep URL grouping, resume offers, templates, manual whole-stash deletion, and pre-expiry warnings out
  of scope. Pair deletion, clear, and literal copy remain available for retained stashes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes`: Persist pins, apply idle retention, and reconcile active selection and open sidebars.

## Impact

The [coverage index][coverage] and [current stash specification][spec] establish durable selection, activity
timestamps, and a flat list. The [stash model][model] has no pin field, and [the transactional adapter][store]
does not evaluate retention. None of the proposed retention behavior is delivered today.

This affects the shared stash rules, Firefox background and storage adapters, sidebar controls and localization,
and deterministic browser verification. No new host permissions or runtime dependencies are proposed.

[coverage]: ../../../../docs/reference/requirement-coverage.md
[spec]: ../../../specs/analyst-stashes/spec.md
[model]: ../../../../src/SOCStash.Core/Stashes/StashState.cs
[store]: ../../../../src/SOCStash.Firefox/scripts/stashes/store.ts
