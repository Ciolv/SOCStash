<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The stash record requires an immutable createdAt. Activity timestamps change during an investigation.

## Goals / Non-Goals

Update the core stash record and verify Firefox serialization without changing expiry or list order.

## Decisions

Use the same UTC clock reading for creation and initial activity. Record copies retain the original value.

## Risks / Trade-offs

Older records have no reliable creation time. Leave it unknown rather than inventing a date.
