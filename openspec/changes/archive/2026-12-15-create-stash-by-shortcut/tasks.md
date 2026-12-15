<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Verify the Firefox binding

- [x] 1.1 On packaged Firefox ESR and a synthetic fixture, exercise the native command with the sidebar
  closed and open. Record the synchronous authorization inputs, correct window, and real page keystrokes
  after opening. Check revoked and inactive entries, same-host navigation, and a cold background.
  If the binding cannot meet activation and focus requirements together, record the conflict before
  proceeding with the binding. Do not mark the shortcut delivered.

## 2. Route creation through the existing stash workflow

- [x] 2.1 Register the localized default command. Open the sidebar synchronously, then verify the
  initiating document and current activation. Add Vitest cases for ordering, cold background,
  inactive and unsupported sites, navigation, and revocation without a stash write.
- [x] 2.2 Coordinate shortcut creation with live editors using existing interruption and recovery rules.
  Use bUnit and adapter tests to verify a valid draft commits first, invalid or conflicting drafts block
  creation, and a known unresolved draft is not discarded when its view disconnects.
- [x] 2.3 Dispatch creation through existing retention and IndexedDB ordering. Extend transaction workflows
  to verify a single creation per accepted invocation, preservation of an unexpired prior stash, no
  partial active-pointer commit after a write abort, and no create after authorization loss.

## 3. Deliver feedback and fallback

- [x] 3.1 Present localized success and errors without moving focus. Use adapter and rendered tests to
  verify the committed label, no success on rejection, no feedback on an unrelated document, and
  announcement with the sidebar closed before the invocation or already open.
- [x] 3.2 Report an unavailable binding once while keeping sidebar creation available. Verify missing,
  restored, and missing-again registration in adapter tests. Document the shortcut and its Firefox
  fallback for analysts in the existing stash how-to and verify the instructions on the fixture.

- [x] 3.3 Show eligible inactive sites an enable or restore-access action in the invoking window's
  sidebar, including during hydration. Reuse the activation controls and document the second gesture
  in the stash how-to. Verify the unsupported-page notice, offer expiry on tab or document change,
  grant and denial, no access request without action, and no create until a fresh invocation.

## 4. Verify the complete workflow

- [x] 4.1 Run the .NET, Vitest, and rendered Firefox suites, including the architecture tests. Exercise two
  views, activation of the new stash, the next capture, and continued access to the prior stash.
- [x] 4.2 Run the packaged Firefox ESR workflow with the dedicated profile. Record evidence for closed
  and open sidebars, focus in a page input, cold background, authorized creation, an inactive site's
  activation offer, native grant and denial, an unsupported page, missing binding fallback, and
  retention of the active selection after restart. Separate native evidence from rendered coverage.
