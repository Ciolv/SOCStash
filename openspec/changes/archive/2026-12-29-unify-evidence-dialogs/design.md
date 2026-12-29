<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar uses native dialogs for evidence and inline confirmations for clearing fields.
Action styles depend on the surrounding component. A bare destructive button can look like text.

## Goals / Non-Goals

- Share confirmation controls, field summaries and menu conventions across evidence workflows.
- Preserve command routing, Notes warnings, capture behavior, retention and storage.

## Decisions

- Keep native dialogs and their focus management. Share the button group with inline confirmations
  to avoid nesting a second focus handler inside a modal.
- Group destinations as labeled icon buttons. Use the same summary for field details and actions
  to keep long values readable and isolated from controls.
- Use the existing action menu for captured fields to keep icons, spacing and separators aligned.

## Risks / Trade-offs

- Long names or many destinations can push controls outside a narrow sidebar. Test wrapping and scrolling.
- Similar deletion commands have different effects. Verify payloads separately and focus Cancel on entry.
