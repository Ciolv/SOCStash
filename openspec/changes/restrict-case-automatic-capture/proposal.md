<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Limit automatic capture on Kibana cases

## Why

An Attachments grid can list unrelated alerts. Applying STAT-05 to every visible field can store
data from alerts that the analyst never opened.

## What Changes

- Limit automatic pairs on Security Cases to visible fields from a single open alert detail table.
- Keep manual capture, recommendations, visible alert names and automatic capture outside Cases intact.

## Capabilities

### Modified Capabilities

- `detected-pair-capture` adds case-specific eligibility under STAT-05 and PLAT-02.

## Impact

The Firefox detector and observation adapter filter automatic fields before sending values to the background.
Existing authorization, stash identity, statistics and CAP-07 feedback remain in effect.
