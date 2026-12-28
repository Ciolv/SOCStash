<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

A parent already owns evidence sequences, display positions, retention and a notebook. One case can
contain several documents reporting the same value. Names and timestamps alone cannot establish identity.

## Goals / Non-Goals

Preserve one source of truth for each pair and keep capture immediate. Exclude nesting, bulk selection,
scope selectors, modifier linking, configurable name patterns and migration of unpublished test records.

## Decisions

- Store ordered sections with stable IDs inside the parent. Bind memberships by sequence, independently
  of provenance. Cloning on every observation would break shared corrections, references and statistics.
- Keep commands, deduplication, removal suppression and projections in Core under ADR 0001 to 0003.
  Commit associations and evidence together. Never infer ownership from an unrelated visible flyout.
- Use Firefox adapters for visible source evidence, drag events and persistence. Prefer common Razor
  controls for presentation and reuse CAP-07 notifications. Menus provide equivalent keyboard paths.
- Bind a selected section name in Notes by stable ID. A list macro resolves current display order.
  Keep verified rule names separate from editable headings to avoid changing statistics during renames.

## Risks / Trade-offs

Alert identity may be unavailable in virtualized tables. Fall back to the parent for eligible captures.
A relink or removal could invalidate references. Warn and avoid silently rebinding a reused name or number.
Test narrow layouts, inaccessible targets, later scans and stale commands alongside domain invariants.
