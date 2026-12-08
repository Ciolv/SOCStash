<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The active sidebar renders selectable pairs from a snapshot. Shared commands validate and append pairs, while
Firefox serializes commands against one IndexedDB state in a read-write transaction. Existing pair records have
no modification timestamp. See the proposal and pair-editing spec for scope and behavior.

## Goals / Non-Goals

**Goals:** Keep validation and concurrency decisions in shared rules, retain storage compatibility, and make
editing usable with a keyboard and a narrow sidebar.

**Non-Goals:** Implement a general undo system, clipboard binding, or capture of additional metadata sources.

## Decisions

### Use transactional commands with expected state

Address a field by stash ID and immutable sequence, and include the original pair contents in edit and
resolution commands. Recheck identity, original contents, validation, and duplicates inside the existing
transaction. Report conflicts instead of silently overwriting a concurrent change. The alternative of trusting
the sidebar snapshot risks lost updates across windows. Use the same transaction for duplicate deletion and
position recomputation, retaining the capture counter.
Duplicate-resolution deletion is final under `CAP-06 §8` and does not create an undo toast.

### Extend records compatibly

Add a nullable modification timestamp with a missing-field default so existing JSON remains readable. Preserve
all currently stored capture metadata and any declared type when present. New edits retain sequence and position
and use the injected clock. Avoid a destructive IndexedDB migration for an additive field.

### Keep drafts in the sidebar

The component owns transient draft, validation, prompt, and focus state. A keyboard-accessible edit action
supplements the double-click gesture. Coordinate blur, traversal, and stash actions so competing event handlers
cannot drop or submit a draft twice. The background remains authoritative and changes are published through
the existing refresh mechanism. Directly persisting each keystroke would break cancel and validation semantics.

### Resolve lifecycle and failure explicitly

Use visible inline errors and a two-action duplicate prompt. A pending save blocks other stash actions until it
is resolved. On a failed or conflicting commit, retain the draft while the panel exists and report the failure.
Browser teardown cannot guarantee completion of an asynchronous write, so exercise actual Firefox close and
interruption behavior and report any inability to satisfy `CAP-06 §10` rather than claiming conformance.

## Risks / Trade-offs

- [Sidebar teardown may preempt a save] → Verify in packaged Firefox and document any limitation before archive.
- [Multiple windows race] → Compare expected pair contents atomically and test stale edit and delete commands.
- [Duplicate deletion changes positions] → Test contiguous positions and preserved sequence and capture counter.
- [Keyboard traversal could trap users] → Provide Enter and Escape exits and test focus behavior and narrow reflow.

## Migration Plan

Read older records with a null modification timestamp and write the additive field on future changes. Verify
round-trip of a pre-change fixture. Rollback must not discard stored content, and older code may ignore the new
field until another write, so preserve a backup for downgrade verification.
