<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts can already capture ordinary text and explicitly labelled fields. The coverage index and
rendered fixtures leave selected control text, nearby labels and type provenance incomplete.

## What Changes

- Extend manual selection to live text controls and selected ranges spanning controls under CAP-02.
- Recognize nearby labels and definition lists under CAP-03, with an empty declarative profile registry.
- Preserve declared types across both capture paths under CAP-04 and CAP-05 without converting values.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection-capture` covers rendered control selections and provenance.
- `detected-pair-capture` covers structural rules, proximity and link values.

## Impact

Firefox content scripts will send optional metadata through existing stash requests. Shared append rules
will persist metadata using the existing pair shape. No permission, new storage or network access is needed.
