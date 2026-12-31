<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Harden CI tooling

## Why

Dependency installation currently allows npm lifecycle scripts. The Firefox setup command can fetch a missing
Playwright CLI, and npm puts package executables ahead of system Git when running the quality checks.

## What Changes

- Disable install scripts during CI dependency setup and run Firefox installation through the locked Playwright CLI.
- Resolve a trusted Git executable for the quality checks and test how they handle unexpected search paths.
- Document the setup and verification steps for contributors.

## Capabilities

Developer tooling only. The analyst requirements, scenarios and implementation status remain unchanged.

## Impact

The build workflow, repository check scripts, regression tests and developer guidance are affected.
