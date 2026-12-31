<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Cover analyst workflows

## Why

The current coverage run misses sidebar interactions that the regular Firefox suite already exercises.
Preference import and outcome editing also need focused regression tests for failure and recovery.

## What Changes

- Collect production script coverage during selected Firefox workflows with real user interactions.
- Exercise reviewed preference and statistics transfers and template editing in bUnit.
- Test resume settings recovery and storage notifications.
- Include package test results in the .NET coverage reports.
- Document which workflows contribute to the report and how to reproduce the checks.

## Capabilities

Verification only. Existing requirements and OpenSpec scenarios for stashes, resume, capture, preferences
and outcomes remain unchanged. Fixture results do not establish native Firefox integration.

## Impact

Tests, coverage collection and developer guidance change. Product behavior, the measured production
source set and quality gate settings stay the same.
