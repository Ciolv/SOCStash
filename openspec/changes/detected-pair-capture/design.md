<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The existing content instrument listens for deliberate selection and opens an extension-owned shadow prompt.
The background authorizes capture against the current document and commits shared commands through IndexedDB.
The current command hardcodes selection metadata and rejects whitespace in every key. See the proposal and
spec for the desired slice.

## Goals / Non-Goals

**Goals:** Add a read-only, accessible detection path while preserving authorization, stored state, and the
manual selection gesture.

**Non-Goals:** Complete generic field detection or introduce site profiles.

## Decisions

### Explicit associations only

Resolve `label[for]`, nested labels, then `aria-labelledby` in the top-level document. Discard ambiguous,
invisible, or unusable associations. No proximity guessing is included. This limits false positives, while
leaving broader heuristics for a later slice. Enforce the discovery budget and dynamic geometry of `CAP-03`.
Measure discovery after layout has settled and record cold browser layout separately, without treating that
separation as a guarantee of total response time.

### Isolated, accessible presentation

Render outlines in extension-owned shadow UI without modifying page-owned nodes. Coordinate modifier-down,
selection start, pointer-up, cancellation, and revocation as a single gesture state machine. A selection takes
precedence over candidate capture. Provide an extension-owned keyboard candidate chooser without moving focus
on modifier press alone, and ensure the chooser can be dismissed. Test the exact key binding against Firefox
and the existing selection shortcut before finalizing implementation.

### Capture at the transactional boundary

Send a distinct detected-capture command through the existing sender and live-authorization checks. Shared
rules normalize and validate the captured value, deduplicate within the active stash, allocate sequence and
persist metadata in the same transaction. The target stash is resolved at commit. A failed or interrupted
response must not trigger replay or claim success.

### Consistent key validation

For detected pairs preserve internal spaces in the explicitly associated label as requested, remove one trailing
colon, and apply the remaining applicable limits. Manual entry and editing also allow internal spaces while
rejecting other whitespace, as specified by the revised `CAP-02` and `CAP-06`. Test both paths and existing
record edits. The alternative of silently rewriting labels would lose fidelity.

### Capture metadata

Store `captureMethod` and any exposed declared type and preserve both on subsequent edits. Compatibility with
older application versions or existing data is not required at this pre-use stage.

## Risks / Trade-offs

- [SIEM fields lacking explicit labels are missed] → Keep manual selection and document the narrow scope.
- [Page mutation or stale geometry causes wrong capture] → Revalidate candidates at activation and test removal,
  visibility, scroll, resize, and mutation under the prescribed budgets.
- [Keyboard or overlay intercepts ordinary page interaction] → Test trusted gestures, focus, selection, and
  unmodified events in rendered and packaged Firefox workflows.
- [Page labels expose sensitive content] → Inspect only currently authorized visible content and never transmit it.
- [Current editor assumes all keys lack spaces] → Cover value editing, duplicate checks, and persisted old records
  with shared tests before connecting the new capture path.

## Migration Plan

No upgrade or downgrade compatibility is required because the application is not yet in use.
