<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts cannot remove an unwanted captured pair except through duplicate resolution, nor clear a stash.
Immediate removal with independent undo supports correction without losing the investigation context.

## What Changes

- Add single-pair deletion and independent, transient undo toasts, and confirmed irreversible clear-all.
- Allow deletion in any visible stash and reflect committed changes in all open sidebars.
- Restore by capture sequence and recompute contiguous positions, preserving metadata and the capture counter.
- Preserve existing duplicate-resolution deletion without undo and handle storage and concurrent-state failures.
- Reconcile `CAP-07 §3, §5` with the chosen sequence-based restoration semantics before implementation.

## Capabilities

### New Capabilities

- `pair-removal`: Explicit deletion, clear-all, and independent undo of captured pairs.

### Modified Capabilities

- `analyst-stashes`: Expose removal for any visible stash and propagate committed deletion and undo to views.

## Impact

Shared stash commands, Firefox transaction and sidebar adapters, localized controls and feedback, and tests are
in scope. Clipboard, expiry, and pin management are separate changes. No new runtime dependency is expected.
