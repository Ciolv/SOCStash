<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Detected pair capture

## ADDED Requirements

### Requirement: Offer usable fields within the capture budget

Firefox SHALL limit discovery to CAP-03 §13 and offer only fields with a valid key under CAP-02 §7
after CAP-04 §3 normalization.

#### Scenario: Dense virtualized results

- **WHEN** a settled grid contains visible results and offscreen rows and columns
- **THEN** discovery yields visible fields within 50 ms and returns at most 500 candidates
- **AND** hidden rows and columns are unavailable

#### Scenario: Invalid detected label

- **WHEN** the extracted name is empty, exceeds 128 characters or contains whitespace other than spaces
- **THEN** neither the pointer highlights nor the chooser offer the pair

#### Scenario: Known validation rejection

- **WHEN** the stash rejects a detected key or an empty value
- **THEN** CAP-07 feedback identifies the rejection without suggesting a write might have succeeded
