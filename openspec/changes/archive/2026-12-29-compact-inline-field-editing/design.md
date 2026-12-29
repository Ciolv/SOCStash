<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The read view uses a responsive grid. A single editor rule forces that grid to one column and
the edit buttons add a second row.

## Goals / Non-Goals

Preserve the field boundaries, neighbouring content and existing command behaviour.
Leave the detached recovery editor, data model and read-only layout alone.

## Decisions

Retain the grid tracks. Reuse the current icon buttons, labels and handlers in a compact control
with a visible focus ring. Reserve the stored value's wrapped height using its existing typography
and line clamp. CSS layout responds to resizes without script measurements. Keep feedback in flow.

## Risks / Trade-offs

The two actions reduce the text area. Permit scrolling inside the edit control and let buttons
wrap when the available width cannot support a usable text field and two accessible targets.
Verify long values, stacked and wide layouts, validation and keyboard access in Firefox.
