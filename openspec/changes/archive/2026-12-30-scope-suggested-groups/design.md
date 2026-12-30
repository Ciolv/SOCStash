<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

GroupSettings renders the existing preview under the saved list. GroupSession holds selections between renders.

## Goals / Non-Goals

Scope suggestions to Add group. Retain the existing preview algorithm and independent manual submission.

## Decisions

- Empty and populated lists and Edit group omit suggestion controls. Keep the existing record and transfer actions.
- In Add group, place the suggestion button after the form with EditorActions. This keeps preview and bulk creation
  independent of the required pattern and other manual fields.
- Reuse the current empty status, host checkboxes, counts and disabled confirmation while busy or unselected.
  Keep keyboard focus while counts update. Return to Add group on cancellation and successful confirmation.
- Reset the preview and selected hosts with the group draft. Retain the existing error and toast handling.

## Risks / Trade-offs

Long translations and many hosts can require scrolling. Check narrow, medium and wide screens with both themes.
