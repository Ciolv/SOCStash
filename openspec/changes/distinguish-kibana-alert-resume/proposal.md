<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Distinguish Kibana alert investigations

## Why

Two alert flyouts in Kibana differed only in a query parameter that GRP-01 currently ignores.
A single saved alert can produce a misleading offer on another alert, while saving both prevents either offer.

## What Changes

- Refine GRP-01 §3 for PLAT-02. Recognized Alerts flyouts must agree on both index and document ID.
  Keep exact creation URL ownership under STASH-10 §7, including every filter.
- Apply the same identity to temporary suppression and the final eligibility check.
  Leave the sidebar offer opt-in and keep history updates from generating offers.
- Align GRP-01 §4, §7 with the existing BIND-03 §6 exclusion and ambiguity tests.

## Capabilities

### Modified Capabilities

- `stash-resume` distinguishes supported alert records while ignoring unrelated query changes.

## Impact

Core matching and the private Firefox offer response, synthetic tests and resume documentation.
No new permission, saved stash format, page inspection, external request or automatic activation.

The decision for review is whether to refine the match only for recognized Alerts flyouts.
The current generic rule remains appropriate on other routes. Unsupported flyout formats would
yield no offer so analysts can select a stash manually.
