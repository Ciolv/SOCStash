<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Readable selection capture prompt

Both CAP-02 gestures SHALL open the same branded prompt with a single-line preview, a focused labeled field,
a distinct Save action and a keyboard-accessible Cancel action.

#### Scenario: Light and dark surfaces

- **WHEN** an analyst captures text with Ctrl selection or Ctrl+Shift+X
- **THEN** the prompt follows the page or browser color scheme and keeps focus visible
- **AND** forced colors preserve control boundaries

#### Scenario: Limited space

- **WHEN** a long selection ends near the viewport edge or inline feedback appears
- **THEN** the preview truncates for display and the actions remain reachable within the viewport
- **AND** prompt styles do not change the underlying page
