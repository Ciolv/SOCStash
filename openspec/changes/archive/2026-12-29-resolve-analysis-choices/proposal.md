<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts cannot use an analysis template such as `{{_version}}` when two alerts have supplied that field.
Offer the same explicit value choices as query templates to avoid rewriting the report or guessing an occurrence.

## What Changes

- Ask for each ambiguous unindexed occurrence before copying or inserting an analysis.
- Preserve parent-wide selection, indexed references and existing errors for missing fields.

## Capabilities

### Modified Capabilities

- `outcome-workflows`: Resolve ambiguous report fields with the query template chooser.

## Impact

Affects Core report binding, Common picker controls, Firefox panels, WF-02 and workflow tests.
