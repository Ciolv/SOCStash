<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Case alert observation

## Context

The detector recognizes case alert detail rows, attachment grid cells and generic associations.
STAT-04 and STAT-05 currently consume the same visible candidate list.

## Goals and non-goals

Restrict automatic pairs without changing site authorization, manual selection or visible alert name collection.

## Decisions

Retain the provenance of recognized case detail rows in the Firefox detector. Re-evaluate the visible
table on each observation. Only one visible table may contribute pairs. A query parameter alone cannot
establish which fields belong to an alert. Continue to feed all visible candidates to STAT-04.

Keep DOM decisions in the page adapter. Core still validates the active record, policy and duplicate rules.

## Risks and verification

Use fixtures with eligible grid cells and generic fields behind a detail table. Exercise opening, scrolling
and closing the detail and confirm that no grid value is sent for automatic capture.
