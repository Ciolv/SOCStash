<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar uses a grid beside the stash list. Its sizing observer estimates row capacity
without accounting for all padding and does not reliably see height-only viewport changes.

## Goals / Non-Goals

Preserve group order and keyboard access. Leave the horizontal and all-groups modes unchanged.

## Decisions

Use vertical writing with a half turn and fill columns in keyboard order. Account for gaps
and padding when fitting tracks. Recompute the grid on resize, including height changes.
Allocate enough rows to accommodate every tab and allow a single scrollbar only when needed.

## Risks / Trade-offs

Long names may still be shortened in the switcher. Keep accessible button text intact
and test narrow widths, reversed labels, keyboard focus and the transition to scrolling.
