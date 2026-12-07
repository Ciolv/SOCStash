<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Establish exact Firefox behavior

- [x] 1.1 Extend the packaged entry probe and record pass, fail, or unverified for each pattern class on
  the minimum supported Firefox build. Include positive controls and same-grant nonmatches for already-open
  and new documents, plus case, escaping, wildcard, query, fragment, and host boundary cases.
- [x] 1.2 Evaluate a document-bound dispatch candidate, including timing, tab replacement, same-document
  URL changes, and grant loss. Record which classes are safe for both activation paths and which stay inactive.
- [x] 1.3 Reconcile the `BIND-01` reference and ADR 0004 with the measured dispatch rules. Verify no documented
  path relies on broad execution or silently changes `CAP-01` entry validity.

## 2. Implement the Firefox activation slice

- [x] 2.1 Implement the activation planner and grant-aware Firefox adapter. Unit tests cover exact supported
  entries, unverified entries, missing grants, and shared grants without creating broad registration.
- [x] 2.2 Implement startup, permission, and settings reconciliation with stale work invalidation and
  teardown. Verify ordering, removal, and grant revocation with controlled adapters and packaged fixture cases.
- [x] 2.3 Add the toolbar first-use activation control and sidebar entry management. Verify keyboard operation
  and localized feedback for active, unsupported, denied, revoked, and failed states in component tests.
- [x] 2.4 Run the existing ArchUnitNET suite to verify that .NET dependencies still point inward.
  Add a targeted rule only if this slice introduces a .NET boundary the suite does not already cover.

## 3. Verify the integrated binding

- [x] 3.1 Run the packaged workflow on the supported Firefox baseline, including the native prompt,
  navigation races, removal, reload-free teardown, and startup reconciliation. Record the build and separate
  manual from automated checks. Verify matching documents run the probe and rejected documents never enter it.
