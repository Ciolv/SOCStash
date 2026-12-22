<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Validate the Firefox capture foundation

## Why

The first analyst workflow depends on exact document activation and durable writes from a Firefox background context.
Neither is established by the current sidebar scaffold or persistent-profile smoke test.

## What Changes

- Test the boundary between `CAP-01` and `BIND-01` in packaged Firefox using matching and nonmatching documents
  on the same granted host, including a query-specific entry.
- Test shared C# execution with the sidebar closed, overlapping capture and stash selection, and IndexedDB recovery
  after background interruption. Trace to `STASH-02`, `STASH-03`, ADR 0002, and ADR 0003.
- Record reproducible evidence, manual versus automated checks, and any decisions the first product proposal needs.

## Capabilities

### New Capabilities

None. This change produces fixture-only probes and findings, not a product feature.

### Modified Capabilities

None. Any binding or requirement revisions will be reviewed separately.

## Impact

The spike touches temporary Firefox packaging and test fixtures, the shared C# command path, and a dedicated local
Firefox profile. It uses synthetic data only. Production capture, sidebar workflows, allowlist management,
clipboard, query templates, and live SIEM integration are out of scope.
