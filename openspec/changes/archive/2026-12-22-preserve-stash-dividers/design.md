<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The expanded active list item uses `display: contents` so its details can follow the summaries.
Its border has no box to paint on. Inactive items already paint their borders.

## Goals / Non-Goals

Keep a single divider at each row boundary. Preserve the active details placement and compact view.

## Decisions

Have the visible active summary inherit its row's top border. This follows the existing theme colors and
avoids moving the details or duplicating borders on inactive rows.

## Risks / Trade-offs

Computed styles on a boxless list item can appear correct. Check the visible summary in Firefox after each toggle.
