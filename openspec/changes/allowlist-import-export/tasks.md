<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. File contract

- [ ] 1.1 Add v1 schema and reference examples. Check empty, mixed and malformed fixtures against the schema.
- [ ] 1.2 Pin and review the validator generator, wire it into builds and verify schema and validator in publish output.
- [ ] 1.3 Test then implement local parsing and export projection. Run Vitest for version errors, locations,
  round trips, empty lists and exclusion of transient and investigation data.

## 2. Background coordination

- [ ] 2.1 Test then implement shorthand expansion and merge using the shared parser. Verify case-sensitive constraints,
  invalid strings, overlapping scopes, repeated imports and counts in Vitest.
- [ ] 2.2 Add typed sidebar-only messages for snapshot and import. Verify other senders cannot read or change settings.
- [ ] 2.3 Serialize merges with existing changes. Test concurrent saves, pending tokens, denial flags, failed writes
  and zero writes for rejected or duplicate-only files with the coordinator fixture.
- [ ] 2.4 Reconcile once after persistence. Test missing and existing grants, unsupported entries, restart and
  post-save activation failure without permission prompts or broader registration.

## 3. Sidebar workflow

- [ ] 3.1 Add localized managed-site controls, privacy guidance and result announcements in Home.razor.
  Verify keyboard access, busy state, counts and errors with component tests.
- [ ] 3.2 Implement file input and download in the sidebar adapter. Test cancellation, repeat selection, read failure
  and object URL cleanup in Vitest.
- [ ] 3.3 Extend Playwright sidebar fixtures to verify download, reimport, access recovery and reflow at 196 px.
- [ ] 3.4 Write a setup guide covering sensitive patterns and existing grants. Follow it in two Firefox ESR profiles
  and record offline round-trip, cross-window refresh and restart results.

## 4. Integration

- [ ] 4.1 Run strict OpenSpec validation, .NET tests, Vitest and rendered browser workflows. Record any limitations.
