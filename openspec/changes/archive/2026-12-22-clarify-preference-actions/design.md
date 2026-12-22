<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The same management views serve narrow sidebars and wide layouts with a preference navigation column.

## Goals / Non-Goals

Make settings easier to scan and edit while preserving workflows, transfer validation and keyboard access.

## Decisions

- Use definition lists with explicit localized labels for pool and group properties. Stack cells at narrow
  widths so long patterns and translated labels can wrap without a horizontally scrolling table.
- Give actions visible boundaries and use locally bundled symbolic icons with accessible names.
  Keep edit and destructive actions near the record they affect.
- Align site patterns, textual states and actions in responsive rows. Keep file actions visually grouped
  apart from record management and distinguish disabled exports.

## Risks / Trade-offs

Extra labels add height in the narrowest view. Verify reflow, long values, theme contrast and keyboard focus.
