<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts writing reports have to remember every placeholder. Query suggestions under TPL-01 §11
forget keys when their last stash expires, even when STAT-01 retains the name.

## What Changes

- Offer active-group field history and retained keys alongside WF-02 special placeholders after `{{`.
- Retain language-specific comparisons when typing a plain query prefix.
- **BREAKING** Reserve the eight unquoted special names in queries. Quote a literal key with JSON.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `query-templates` adds history and special values to explicit completion and formatted copy.
- `outcome-workflows` adds the same placeholder experience in Markdown.

## Impact

Extend Core template rules and Firefox editor wiring. Reuse the Notes popup and local counters.
No new storage, browser permissions or remote services.
