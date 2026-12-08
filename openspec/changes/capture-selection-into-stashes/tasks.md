<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## 1. Qualify the Firefox background path

- [x] 1.1 Qualify on-demand shared C# dispatch in the packaged extension on the configured Firefox ESR
  baseline with the sidebar closed. Record the version, package and profile setup, and cold and woken
  command results. Confirm the same extension stays installed after a full restart before depending on it
  for acceptance. If the candidate fails, review the hosting choice under ADR 0002 before continuing.

## 2. Implement shared stash and capture rules

- [x] 2.1 Write xUnit tests with a controlled clock and test store for initialization, stable IDs,
  creation, switching, and restore without touching activity. Implement the Core commands to pass them.
- [x] 2.2 Drive append with xUnit cases for blank input, trim-only normalization, UTF-8 limits, key rules,
  per-stash duplicate scope, metadata, sequence and position, and both orderings of save versus switch.
  Verify the chosen stash alone changes and failed validation does not initialize or write state.
- [x] 2.3 Extend ArchUnitNET checks as needed to verify that shared application code has no dependency
  on Firefox, Blazor, or IndexedDB adapters.

## 3. Connect Firefox storage and authorized capture

- [x] 3.1 Implement versioned IndexedDB persistence and background dispatch. Verify create-and-activate and
  append against real transactions, including overlapping commands, interruption before and after commit,
  recovery in a new background instance, and committed results only.
- [x] 3.2 Extend existing instrumentation with the localized selection prompt and save feedback. Cover
  modifier latching, keyboard activation, cross-element text, focus, cancellation, validation, duplicate
  feedback, and an unconfirmed save using adapter tests and deterministic rendered fixtures.
- [x] 3.3 Test sender and document authorization and teardown with adapter tests and packaged ESR. Check
  a non-enabled control, already-open and newly loaded matching pages, removal and revocation without
  reload, cold wake, and that unauthorized or disconnected drafts do not produce a new write.

## 4. Add the native stash view

- [x] 4.1 Add localized stash list, create and select actions, active indication, empty state, and
  numbered pairs next to site management. Verify with bUnit that the UI renders snapshots, sends
  explicit commands only, and reports creation and failure without modifying state on render.
- [x] 4.2 Wire committed refresh and rehydration. Verify in browser-rendered fixtures that keyboard
  actions and feedback work at narrow widths, two views converge, and a reopened view renders the
  latest state. Verify in native Firefox that the sidebar works with no host access and never opens
  itself for capture feedback.

## 5. Verify the packaged ESR workflow

- [x] 5.1 In a dedicated persistent Firefox ESR profile, use a synthetic default-port scheme-and-host
  fixture through the real toolbar and optional permission flow. Capture into A with the sidebar closed,
  open it to create B, capture a different value into B, and select A. Fully exit and reopen Firefox in the
  same profile. Before selecting B, assert A is active and only A's pair is displayed. Then select B and
  assert only B's pair is displayed. Record the extension and browser versions, assertions, and any manual
  native steps in change evidence. Do not substitute a rendered fixture for the packaged ESR result.

## Workflow follow-up

- At archive, review the requirement coverage index against the packaged and automated evidence.
  Record only delivered clauses and their limits.
