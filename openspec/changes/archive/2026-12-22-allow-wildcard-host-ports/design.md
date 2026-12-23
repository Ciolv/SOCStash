<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Site controls, imports and group settings share the parser. Firefox host permissions cannot express a port.

## Goals / Non-Goals

Support ports after a whole-host wildcard. Leave group precedence and host access requests unchanged.

## Decisions

Allow optional decimal port digits after the wildcard and use the same URL parser as for literal hosts
to check the range. Reject a subdomain wildcard prefix on a whole-host wildcard.
Keep the original authority when building the saved pattern because URL normalisation drops default ports.

## Risks / Trade-offs

Firefox requires access across ports. Test the projected permission separately from the constrained
match to prevent that broader scope from authorising page interaction on another port.
