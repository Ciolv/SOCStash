<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

A permanent creation counter currently doubles as the default visible number. Stashes already support
a separate fallback number when an analyst reserves a localized label by naming another stash.

## Goals / Non-Goals

Keep survivor labels and internal identity stable. Leave expiry, active selection and pair ordering unchanged.

## Decisions

- Allocate from the maximum surviving fallback in the same transaction that creates the stash.
  Include named stashes so clearing their names restores a reserved label.
- Continue to use the creation number when a record has no explicit fallback. Store a separate number
  when the two differ. Localized conflicts advance the display number only.

## Risks / Trade-offs

A replacement can have the same visible label as the deleted investigation. Commands still target
the unique stash ID. Verify stale commands and feedback independently of display numbers.
