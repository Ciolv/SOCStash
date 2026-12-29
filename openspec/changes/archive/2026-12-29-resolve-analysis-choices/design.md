<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Both template kinds parse placeholders in Core. Reports additionally bind notebook references and special names.

## Goals / Non-Goals

Resolve repeated fields per occurrence without changing saved syntax, indexing, authorization or template scope.

## Decisions

Use the existing query part model for a report's selectable fields. Resolve choices by capture sequence.
Share one Razor source and action control for the two dialogs. Keep the requested action and chosen draft
local to the analysis panel. A stale report must never overwrite new Notes.

## Risks / Trade-offs

Invalidate a pending choice if its evidence changes. Preserve notebook bindings through append and clipboard fallback.
