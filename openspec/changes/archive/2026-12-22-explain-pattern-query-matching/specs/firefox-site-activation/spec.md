<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Explain the effect of extra query parameters

For the CAP-01 trailing wildcard hint, the sidebar SHALL use only the explicit pattern draft.
It SHALL explain the effect of extra query parameters when a valid pattern lacks a trailing
wildcard, without reading tab URLs, rewriting the pattern or blocking submission.

#### Scenario: Explicit path without a final wildcard

- **WHEN** an analyst types a valid pattern with a fixed suffix
- **THEN** the input has an accessible explanation that extra query parameters can prevent a match

#### Scenario: A wildcard or shorthand covers the suffix

- **WHEN** the analyst ends the pattern with a wildcard or replaces it with host shorthand
- **THEN** the hint clears without a permission request
