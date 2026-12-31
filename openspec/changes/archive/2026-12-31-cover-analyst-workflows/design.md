<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The existing Firefox coverage fixture records one page. Analyst workflows can open multiple sidebars
and a separate page that dispatches background commands against IndexedDB.

## Goals and non-goals

Exercise production code through a representative set of analyst workflows. Keep the full uninstrumented
suite and packaged extension checks separate under ADR 0005. Do not change runtime code or narrow the
production sources used for coverage.

## Decisions

- Route the instrumented scripts for the test's browser context so every participating page can use them.
  Record results independently per live page and require production coverage from every selected test.
- Keep source map checks when combining Firefox and Vitest counters. Run the existing Vitest suite plus
  the focused Firefox workflows before merging reports. The jsdom transform can add a second counter
  for a URL expression. Preserve both counts and compare every shared location before adding hits.
- Use bUnit with controlled interop responses for import, stale review, resume and template editing.
  Assert visible state and writes after failures as well as successful actions.
- Collect XML for the package tests with the existing .NET coverage tool. Keep architecture checks
  on the original assemblies.

## Risks and trade-offs

Rendered workflows add CI time. Select workflows with distinct behavior and keep browser state isolated
per test. The browser fixture records the current documents only. Earlier documents can be lost on navigation.
