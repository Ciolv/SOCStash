<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The registry in Core already feeds language pools and templates. Firefox already resolves structural
pairs before generic ones. Its empty profile list reflects the original CAP-03 baseline.

## Goals / Non-Goals

Preserve saved IDs, captured strings and capture gestures. Exclude runtime plugins, extra host access,
query execution, automatic language switching and inspection of hidden application state.

## Decisions

- Keep the C# registry as the single entry point. Validate each built-in collection of output formats
  before freezing the combined dictionary. Reject duplicate keys explicitly because construction from
  key-value pairs can otherwise replace a prior registration. Keep Elastic quoting behind this contract.
  ArchUnitNET protects this separation. A dynamic plugin loader would add trust and lifecycle issues
  for no benefit with bundled providers (ADR 0001).
- Keep URL and structural rules as data in Firefox. Match the route separately from its parameters.
  Use local visible labels and values, with structural metadata only for associating them. Hard-coded
  tenant names or generated CSS classes would make other installations brittle.
- Reuse the ordinary candidate, capture and CAP-07 paths. Running a second capture listener could save
  a pair twice. Measure depth from each matched profile container to avoid losing fields beneath layout
  wrappers. Share one clock and candidate limit across profile and generic discovery.

- Verify the capture URL against the current top-level document before saving (ADR 0006).
  A same-document transition can change the URL while keeping the content script alive.
- Distinguish temporary column actions from an obscured results grid. Exclude navigation controls
  before offering candidates through either interaction path.

- Extract the raw declaration only from markup associated with the captured field. Normalize the
  category in Core and keep the original string and metadata together. Pass the selected category to
  the formatter without coupling language providers to stash objects. A type alone cannot authorize
  unquoted text. Check the entire value against a narrow literal grammar on every render, including
  after edits. Keep localized dates quoted because the displayed text can lack a time zone.

## Risks / Trade-offs

- Kibana markup changes can invalidate a profile. Require unambiguous associations, retain silent
  fallback and test representative structures with synthetic data (ADR 0005).
- Virtualized rows can change between highlighting and capture. Check the current visible pair before
  saving to avoid stale results.
- Real deployments vary by view and version. Record the observed scope separately from fixture
  and formatter tests. Exclude tenant details and investigation data from source and screenshots.
