<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar pattern reference and ADR 0001 place reusable controls in Common.
StashPanel still renders three private action groups and resume overrides the primary palette.

## Goals / Non-Goals

Share controls, preserve pending edits and make confirmation choices keyboard reachable.
Keep existing commands, destructive scope, Undo eligibility and automatic resume policy.

## Decisions

- Delete referenced field, active or inspected follows clear prompt.
  Reuse DeleteActions, Cancel focus and Escape.
- Edit duplicate, with optional Notes warning follows clear prompt.
  Reuse DeleteActions, reach Discard and Delete.
- Delete stash, idle or with draft follows section dialog.
  Extend DeleteActions for focus during a busy modal.
- Clear pairs and delete section follows section dialog.
  Keep existing DeleteActions with optional alternative.
- Rename and field validation follows retention error.
  Reuse inline Notification and link each message to its editor.
- Resume offered and dismissed follows new section actions.
  Reuse primary and secondary button styles.

Retain caller-owned context and warnings. Let keyboard users reach duplicate choices without advancing to another
field. Keep resume passive on arrival. Use Firefox fixtures to compare narrow and wide layouts in both themes.

## Risks / Trade-offs

Native disabled buttons can drop focus during modal submission. Preserve the existing guarded handlers and
focusable busy state. A duplicate edit is a separate choice from invalid text, which still blocks traversal.
