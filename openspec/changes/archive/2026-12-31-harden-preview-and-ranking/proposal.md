<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Analysts preview untrusted values. Markdown matching needs a time limit and a safe fallback.
A grouped query should count as complete only when all distinct field keys are available.

## What Changes

Bound the list and inline patterns and preserve unformatted text if a match times out.
Use integer counts for completeness while retaining the existing partial match ranking.

## Capabilities

WF-01 and STAT-03 already describe these behaviors. No product requirement changes.

## Impact

Common Markdown rendering, Core query ranking, regression tests and documentation.
