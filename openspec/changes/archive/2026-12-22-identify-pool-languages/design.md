<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar owns the label registry. Reconciliation passes message keys and arguments to the sidebar.

## Goals / Non-Goals

Make saved choices and failed removals identifiable. Keep the compact workspace selector and storage format unchanged.

## Decisions

Reuse the editor's registry lookup for both saved fields so new labels appear consistently.
Use the same stash name or fallback number and original language ID on success and failure.
A language ID remains available even when an updated registry no longer recognises it.
Keep retry records limited to IDs to avoid persisting stash names in settings.

## Risks / Trade-offs

Longer labels need room to wrap. Exercise the overview at the existing narrow viewport.
Check both rejected writes and explicit failure responses so every failed clear has context.
