<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

A stash write can fail independently of Firefox local storage.

## Goals / Non-Goals

Preserve invalidation across reload without exporting stash metadata or modifying retention.

## Decisions

Store only failed stash and language IDs in a separate local retry list. Serialize reconciliation with
explicit changes. Discard obsolete records when the stash or override changes.

## Risks / Trade-offs

If both stores reject writes only the current view can remember the failure. Report the failure
and keep the fallback effective.
