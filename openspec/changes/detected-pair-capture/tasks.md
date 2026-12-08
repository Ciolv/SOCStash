<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Shared capture and compatibility

- [ ] 1.1 Add controlled-clock xUnit tests for detected capture, spaced labels, normalization, size limits,
  duplicates, active-stash ordering, and metadata, then implement the command until they pass.
- [ ] 1.2 Allow internal spaces in manual capture and edits while rejecting other whitespace, verified with xUnit
  regression tests for trimming, editing, duplicates, provenance, and existing stored keys. Update prompt and
  editor validation and localized messages, verified by bUnit and rendered manual-capture workflows.
- [ ] 1.3 Add compatible metadata and verify pre-change serialized fixtures and downgrade round-trips preserve data.
- [ ] 1.4 Extend authorized Firefox dispatch and atomic storage for the new command, verified by adapter tests
  for stale authorization, conflicting stash switches, interrupted writes, and no automatic replay.

## 2. Detection and interaction

- [ ] 2.1 Implement bounded explicit-association discovery with Vitest coverage for precedence, ambiguity,
  visibility, current values, empty values, and unsupported structures.
- [ ] 2.2 Implement extension-owned highlights and refresh, verified by rendered tests for geometry, viewport,
  mutation, scroll, resize, budget enforcement, release, and revocation without host-page mutation.
- [ ] 2.3 Implement pointer and keyboard candidate capture, with rendered tests for focus, cancellation,
  selection precedence, trusted gestures, regular page interaction, and error feedback.
- [ ] 2.4 Add localized labels and user-facing instructions for the supported associations and keyboard path,
  verifying accessibility and the documented workflow in a browser-rendered fixture.

## 3. Integration

- [ ] 3.1 Exercise the packaged Firefox ESR extension with synthetic authorized and unauthorized pages, including
  capture, selection, revocation, restart, and documented limitations in a findings artifact.
- [ ] 3.2 Run Core, architecture, TypeScript, and browser checks, record commands and outcomes, and fix regressions.

## Workflow follow-up

- Review and update requirement coverage from delivered evidence when archiving the change.
