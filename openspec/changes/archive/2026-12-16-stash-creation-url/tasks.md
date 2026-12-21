<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared ownership and persistence

- [x] 1.1 Drive the optional URL and source model with xUnit cases for fresh creation, exact reuse, no number
  allocation on reuse, null URLs, and preservation of pairs and metadata. Implement the Core transition.
- [x] 1.2 Drive set, clear, conflict, and expiry with controlled-time xUnit cases. Verify URL edits do not renew
  retention and a stale or deleted target cannot be written. Implement transactional edit results.
- [x] 1.3 Extend dispatch and the IndexedDB command and reply shapes. Verify legacy JSON loads without backfill
  and run deterministic IndexedDB workflows for competing claims, aborted writes, and active-pointer recovery.

## 2. Firefox URL boundary and creation actions

- [x] 2.1 Implement the common URL sanitizer with Vitest cases for parser validity, unsupported schemes, userinfo,
  raw and encoded delimiters, and exact path, query, and fragment preservation without a length cap.
- [x] 2.2 Resolve the initiating window's tab metadata under current site access. Verify missing metadata, tab
  switches, revoked grants, temporary access, and concurrent windows with controlled Firefox adapter tests.
- [x] 2.3 Connect sidebar and shortcut creation to the shared transaction, preserving existing editor and shortcut
  guards. Verify localized feedback distinguishes creation, reuse, and no URL without exposing raw metadata.

## 3. Sidebar URL controls

- [x] 3.1 Add localized URL details, current-tab availability, manual edit, and clear. Use bUnit cases for keyboard
  save and cancel, inline errors and notices, focus restoration, and display of committed state.
- [x] 3.2 Implement background completion for sanitized URL drafts on teardown. Verify explicit cancellation,
  invalid or stale drafts, disconnect ordering, and reopening feedback with controlled adapter tests.
- [x] 3.3 Add exact copy and single foreground open in the sidebar's window. Test full clipboard text, failure,
  stale targets, and window routing with bUnit and adapter tests.
- [x] 3.4 Update the [investigation stash guide] with setting, reuse, copy, and open. Check its keyboard steps
  against the delivered controls and distinguish recording a URL from later opening it.

## 4. End-to-end verification

- [x] 4.1 Run deterministic Firefox workflows at 196 px with competing views. Verify refresh, no backfill, reuse,
  exact copy, and keyboard operation alongside existing capture, editor, and retention flows.
- [x] 4.2 Run packaged Firefox ESR checks with two native windows and synthetic URLs. Record findings for window
  routing, active grants and revocation, shortcut focus, last-input sidebar teardown, and restart persistence.
- [x] 4.3 Run the .NET, TypeScript, rendered Firefox, and ArchUnitNET checks and record any verification gaps
  separately from delivered behavior.

[investigation stash guide]: ../../../../docs/how-to-guides/keep-an-investigation-stash.md
