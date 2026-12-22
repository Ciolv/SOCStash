<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The settings file uses its own version field. The review boundary discards validation details.

## Goals and non-goals

Preserve the current version and merge decisions. Keep existing pool duplicate diagnostics and
the LANG-03 §9 handling of unresolved assignments. Leave the managed sites document unchanged.

## Decisions

Pass validation locations as JSON pointers to the localized review error. Report malformed JSON
without guessing a field. Check the version first so future fields cannot hide an upgrade requirement.
Clear pending review on failure so a previous file cannot be applied accidentally.

## Risks and trade-offs

Only the first detected error is reported. Use known field names and array offsets to avoid echoing
sensitive settings values. Pool parsing identifies the collection when no row detail is available.
