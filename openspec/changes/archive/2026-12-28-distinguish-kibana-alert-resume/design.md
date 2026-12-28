<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Exact saved URLs distinguish queries. The Core resume lookup and Firefox Not now comparison
currently discard all queries. See [the proposal](proposal.md) for the observed collision.

## Goals / Non-Goals

Distinguish the observed alert detail format without changing activation, alert URL ownership,
grouping, expiry, user consent, generic matching or navigation triggers. Keep the existing session
storage lifetime. Exclude other flyout formats, deep links and saved searches from the new rule.

## Decisions

- Refine the Core resume key only for paths ending in `/app/security/alerts` with an optional trailing
  slash. Keep the full path, including any space prefix. Accept a single `flyoutV2` value shaped as
  `!((documentId:<id>,indexName:<index>,kind:document))` after URL decoding. Match a 64-character
  lowercase hexadecimal ID and a simple index name. Reject duplicate parameters, multiple documents
  and unsupported shapes. Avoid a general parser for arbitrary application state.
- Keep host, path and fragment as the common identity. Include the alert identity for supported
  flyouts and ignore volatile filters. Whole URL comparison would make filter changes break resume.
  A list and a detail cannot be the same record.
- For Security Cases, cut the stored URL after the case UUID in the Core creation and edit
  commands after ordinary credential removal. Match the exact path segment sequence
  `/app/security/cases/<uuid>` with an optional base and space prefix. Enforce ownership across
  tab changes. Keep origin and space separate for offers. Existing ambiguous owners block offers.
  Authorize the complete URL and preserve field provenance. Do not rewrite existing stashes on load.
- Return the matching key from Core to the Firefox background with the private offer. Apply the same
  key for postponement there. Do not send it to the sidebar or page, log it or store it with the stash.
  Preserve authorization checks and recompute eligibility inside the existing acceptance transaction.
- Preserve the existing self-opened tab test. An extension-opened tab remains excluded until a
  different URL commits. A history change clears pending and visible offers without issuing new ones.
  A repeated notification for the same document and exact URL keeps the existing deadline.

## Risks / Trade-offs

A future Kibana format can prevent offers until explicitly supported. Manual selection stays available.
Apply the temporary suppression check after Core lookup to avoid carrying two record parsers.
Do not add any host permissions or read rendered page content to identify a document.
