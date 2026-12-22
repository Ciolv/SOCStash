<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Mixed selections include live field values but can join separate lines into one token.
Field detection checks the viewport but can offer pairs entirely clipped by a container.

## What Changes

- Preserve line boundaries between rendered blocks during mixed selection capture under CAP-02 §2–4.
- Exclude fully clipped labels and values from both capture gestures under CAP-03 §7 and CAP-04 §1.

## Capabilities

### Modified Capabilities

- `selection-capture` preserves line breaks around live controls.
- `detected-pair-capture` respects ancestor clipping when deciding whether a pair is visible.

## Impact

The changes affect the Firefox selection and detection scripts and their rendered tests.
Stored data, translation strings, activation rules and permissions stay unchanged.
