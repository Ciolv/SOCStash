<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Quality checks design

## Context

The repository has established test runners and separate browser checks under ADR 0005.

## Goals / Non-Goals

Reuse existing checks. Keep expensive browser tests separate and leave application code untouched.

## Decisions

Pin the duplication tool in its own package and compare against Git history. A repository-wide percentage would
allow one new copy to hide behind unrelated deletions. Use the same entry points locally and in CI.

## Risks / Trade-offs

Clone detection is heuristic. Document the thresholds and report legacy debt without forcing unrelated refactors.
