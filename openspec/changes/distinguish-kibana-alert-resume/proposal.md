<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Distinguish Kibana alert and case investigations

## Why

Two alert flyouts in Kibana differed only in a query parameter that GRP-01 currently ignores.
A single saved alert can produce a misleading offer on another alert, while saving both prevents either offer.

A single case opens at several URLs as analysts move between Activity and Attachments. Keeping
those view details in the creation URL would split an investigation across multiple stashes.

## What Changes

- Refine GRP-01 §3 for PLAT-02. Recognized Alerts flyouts must agree on both index and document ID.
  Keep exact creation URL ownership under STASH-10 §7, including every filter.
- Save a Kibana case URL through its UUID under STASH-10. Share one owner across case views.
- Apply the same identity to temporary suppression and the final eligibility check.
  Leave the sidebar offer opt-in and keep history updates from generating offers.
- Align GRP-01 §4, §7 with the existing BIND-03 §6 exclusion and ambiguity tests.

## Capabilities

### Modified Capabilities

- `stash-resume` distinguishes supported alerts and cases while ignoring unrelated view changes.
- `analyst-stashes` normalizes supported case URLs on creation, editing and ownership checks.

## Impact

Core matching and the private Firefox offer response, synthetic tests and resume documentation.
No new permission, saved stash format, page inspection, external request or automatic activation.

The case rule applies only to a full UUID segment on the Security Cases route.
The current generic rule remains appropriate on other routes. Unsupported flyout formats would
yield no offer so analysts can select a stash manually.
