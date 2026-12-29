<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The stash manages its own disclosure. The two evidence menus use native popovers and inherit
smaller fonts from their headings. Drag hit testing currently looks for the section heading.

## Goals / Non-Goals

Share Razor presentation without changing disclosure ownership. Preserve heading-based reordering.

## Decisions

- Compose a common menu with icon and text actions. Keep labels and callbacks with the caller.
- Resolve field drags from the enclosing section. Restrict section drags to heading hit tests,
  preserving before and after placement. Keep the same Core transaction for mouse and keyboard moves.

## Risks / Trade-offs

Use a distinct field target for an expanded body to avoid making the whole section a reorder zone.
Compare computed styles, verify keyboard access and exercise moves, cancellation and Undo in Firefox.
