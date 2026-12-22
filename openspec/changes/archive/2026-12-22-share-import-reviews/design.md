<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Full preferences already previews a merge. Managed sites currently saves on file selection.

## Goals / Non-Goals

Provide a consistent, keyboard-accessible review without changing merge rules or permission requests.

## Decisions

Extract Razor components for the common review layout and domain-specific rows.
Plan site merges in the background queue and compare the proposed effects again on confirmation.
Keep the selected file in memory only for the current review.

## Risks / Trade-offs

Concurrent edits or grant changes can require a second review. Preserve existing entries on cancellation or failure.
