<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

One Windows job runs every check in sequence. An analysis failure prevents the full Firefox suite from starting,
and a missing SonarQube token can prevent .NET tests from running.

## What Changes

- Schedule formatting and linting, browser workflows, and build with coverage independently.
- Keep coverage and analysis in one workspace and allow verification without a SonarQube token.
- Document job boundaries and how to reproduce failures.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This tooling change leaves product requirements and their coverage status unchanged.

## Impact

Only the GitHub Actions workflow and developer guidance change. Packaging and signing remain separate.
