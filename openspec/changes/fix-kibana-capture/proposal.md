<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Reliable detection on dense investigation pages

## Why

Virtualized tables retain offscreen cells that compete with visible rows for discovery time.
Some labels also produce keys the stash cannot save. A rejected key currently looks like a failed write.

## What Changes

- Prioritize usable viewport candidates while respecting CAP-03 limits.
- Exclude invalid detected keys and distinguish known rejections from uncertain writes in CAP-07 feedback.

## Capabilities

### Modified Capabilities

- `detected-pair-capture` covers dense grids and invalid detected fields.

## Impact

Firefox content scripts, localized feedback, browser fixtures and capture guidance change.
Core remains responsible for validating writes.
