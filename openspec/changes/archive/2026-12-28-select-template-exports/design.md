<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar lists a filtered page but holds a selection across the entire library.

## Goals / Non-Goals

Make export scope explicit. Leave import, language removal and full backups independent.

## Decisions

Use a native checkbox showing the selected count against the full library. Keep selection in C#.
Only the browser sets the DOM-only indeterminate property.
Serialize the chosen records in storage order to match complete backups.

## Risks / Trade-offs

Search can hide selected records. Keep the global count visible even when there are no matches.
