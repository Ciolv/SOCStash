<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

An active ID and capture count cannot distinguish leaving and returning to the same stash.
The sidebar may miss all intermediate states while closed.

## Goals / Non-Goals

Preserve deliberate browsing until a follow event or the loss of the selected group.
Do not reset browsing for an unrelated edit, rename or pin.

## Decisions

Persist a revision in the existing stash transaction on activation changes and successful
active pair restores. Include it in the local follow marker alongside the existing capture count.
Revision zero preserves legacy markers. Use the settings lock to repair a stale selection only
if the relevant settings still match the observed snapshot. Keep markers out of exported settings.

## Risks / Trade-offs

The two stores have separate transactions. A failed preference repair must leave the sidebar
usable and allow another attempt when the view refreshes.
