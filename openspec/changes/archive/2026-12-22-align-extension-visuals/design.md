<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar, popup and isolated page controls have separate style scopes. Preferences and the workspace keep
their state when hidden. The same outcome can appear inside a card, outside it or in a different section.

## Goals / Non-Goals

Keep existing compact controls, green accents and system-aware colors. Preserve distinct roles for confirmations,
nonblocking toasts, errors and inline help. No changes to data formats, access policy or shortcut bindings.

## Decisions

- Use theme variables and shared rules inside the sidebar. Keep the page shadow root isolated.
- Show contextual feedback beside its action and avoid guessing severity from translated text.
- Bound menus and previews by the viewport. Keep full underlying values available for capture and copy.
- Check keyboard focus, light and dark themes, long values and narrow widths in real Firefox rendering.
- Keep synthetic screenshot sets in a separate review bundle. Store the issue register and regression tests in Git.

## Risks / Trade-offs

Generic selectors can expose inactive controls. Scope presentation rules to existing components and avoid
changing visibility. Independently test live-region text and menu keyboard behavior after layout changes.
