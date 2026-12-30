<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Check interop and message contracts

## Why

Renaming a module export, callback or localized key can leave string-based callers broken until a workflow runs.

## What Changes

- Verify Firefox adapter contracts and catalog reads in the existing test suites.
- Document dynamic cases and mutation checks.

## Capabilities

No product requirement changes. This improves verification of USE-01 and PREF-01.

## Impact

Developer guidance and local tests. No production dependencies or permission changes.
