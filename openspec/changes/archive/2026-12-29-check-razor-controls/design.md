<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar uses shared Razor components and native browser interaction in the Firefox host.
String matching cannot distinguish comments, attributes and embedded C# reliably.

## Goals / Non-Goals

Report source locations for markup regressions. Do not claim runtime accessibility or change UI flows.

## Decisions

Inspect intermediate nodes from the pinned SDK before Razor optimizes static markup.
Keep the SDK dependencies inside architecture tests. Use negative snippets for each rule and run
the same checks against the actual components. Preserve ArchUnitNET coverage of compiled callers.

## Risks / Trade-offs

The parser sees dynamic expressions but cannot resolve their values. Keep a short list of documented
exceptions for reviewed components and check the rendered result through existing Firefox workflows.

## Inventory after the initial scan

The missing-route heading and description contained literal English. Keep the existing layout and use
Home's activation translation module. Verify translated text and wrapping at narrow, medium and wide widths
in light and dark themes. All other components are checked without presentation changes.
