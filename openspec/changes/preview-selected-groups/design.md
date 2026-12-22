<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Host shorthand includes subdomains. The preview currently ignores other selected suggestions.

## Goals / Non-Goals

Show the resulting count for each selected pattern and keep unchecked choices informative.
Retain existing validation, precedence and explicit confirmation.

## Decisions

Validate candidate hosts against existing groups. Project all selected groups together in memory.
For each unchecked host calculate the count if added to that selection. Use the existing matcher.
Refresh from the sidebar after checkbox changes and withhold confirmation during recalculation.

## Risks / Trade-offs

Refreshing has a cost proportional to the number of proposals. No new persistence or permissions are required.
