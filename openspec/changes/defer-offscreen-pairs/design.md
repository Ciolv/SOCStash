<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar renders multiline values, dynamic editors and controls with variable heights.

## Goals / Non-Goals

Reduce layout and paint costs. Keep full text in the document for native find and selection.

## Decisions

Use browser-managed content visibility on row bodies with a remembered block size.
Keep ordered list markers and focus targets outside containment. Reserve room for four-digit markers.
Fixed-height list virtualization would require replacing native traversal and measuring each editor state.

## Risks / Trade-offs

The first scroll uses estimated heights until rows are measured. DOM creation still scales with pair count.
Use a Firefox fixture to check that the browser skips distant content and reveals it when focused.
