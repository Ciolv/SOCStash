<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# TypeScript quality controls

## Context

Firefox ships ES modules. The test tools use Node.js and import JSON fixtures under ADR 0005.

## Goals / Non-Goals

Keep Node globals out of the browser compiler. Check test sources without changing emitted scripts.
Preserve existing capture, URL decisions and listener lifecycles.

## Decisions

Use the existing TypeScript compiler and typescript-eslint. Restrict promise lint to browser code.
Run both checks as part of the existing lint command for pre-commit and CI.
Check indexed reads in production and keep fixtures on strict TypeScript.

## Risks / Trade-offs

Type checking adds latency. Use separate compiler inputs for browser and test code.
Verify browser event handlers through tests because the browser ignores listener return values.
