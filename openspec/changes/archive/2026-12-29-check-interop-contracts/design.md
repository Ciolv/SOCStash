<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0001 puts the bridge in Firefox. C# imports modules by generated path and the adapter calls C# by name.
Razor callers render a subset of catalog keys loaded at the panel boundary.

## Goals / Non-Goals

Detect missing names, predictable argument mistakes and localization drift. Leave runtime state to Firefox tests.

## Decisions

Use the TypeScript compiler to resolve exports and inspect callbacks. Check the actual compiled key lists
and catalog using sidebar tests. Include failure examples and give actionable diagnostics.

## Risks / Trade-offs

Source conventions constrain literal call discovery. Document unsupported dispatch and treat potentially
unused translation keys as advisory because some callers compose names dynamically.
