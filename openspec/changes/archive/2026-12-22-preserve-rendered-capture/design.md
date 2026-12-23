<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Firefox can omit input values from selection text. The existing mixed range walker substitutes live values,
but concatenates the parts without considering CSS block boundaries. Detection checks each element's style
and viewport geometry while walking ancestors across shadow roots.

## Goals / Non-Goals

Preserve block breaks in a single range and reject fully clipped pairs within the existing scan budget.
Leave native plain text selections, disjoint range handling and association precedence unchanged.

## Decisions

- Compare the enclosing rendered blocks of successive visible fragments. Use computed display so inline
  styling and nested markup work without modifying the page. Avoid duplicating an existing line break.
- Intersect each endpoint with the viewport and clipping ancestors along the affected axes. The same
  detector runs at discovery and before saving, so a stale chooser entry cannot bypass clipping.

## Risks / Trade-offs

Axis-aligned rectangles cover ordinary overflow containers. Arbitrary masks and occlusion by unrelated
elements are out of scope. Use Firefox fixtures to check real layout, partial clipping and live values.
