<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Strengthen TypeScript checks

## Why

Playwright and Vitest transpile test code without validating types. The production compiler
does not catch every accidental fallthrough and ESLint cannot identify promises given to void handlers.

## What Changes

Check production scripts and test sources in separate compiler projects.
Add type-aware rules to browser scripts, fix findings and document the local and CI checks.

## Capabilities

No product requirement changes. This is a tooling change.

## Impact

Firefox adapters, test fixtures, TypeScript and ESLint configuration and development commands.
