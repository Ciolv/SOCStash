<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Register query output adapters

## Why

PLAT-01 and PLAT-02 call for a shared registry and a reference adapter.
The template formatter and pool labels currently enumerate supported languages separately.
That can expose a choice without a working formatter.

## What Changes

Publish each stable ID, display name and whole-value formatter together.
Provide an Elastic reference adapter and a repeatable conformance suite for TPL-01 §7 and LANG-01.

## Capabilities

### New Capabilities

- `query-adapters` binds a language to a literal formatter.

## Impact

The Core registry serves both language settings and templates. No storage migration or page detection is needed.
