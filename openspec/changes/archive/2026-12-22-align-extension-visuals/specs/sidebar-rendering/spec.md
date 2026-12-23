<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Consistent extension controls and feedback

SOCStash SHALL present recognizable actions, contextual outcomes and visible keyboard focus across
the workspace, Preferences, query templates, popup and capture controls under USE-01 and PREF-01.

#### Scenario: An analyst changes the available space

- **WHEN** a menu or query chooser is visible and the available width changes
- **THEN** the actions remain reachable within the viewport and long labels wrap or have an accessible alternative

#### Scenario: An action succeeds or fails

- **WHEN** the extension reports a result
- **THEN** the message identifies its context and differentiates failure without relying on color alone
- **AND** a long captured value does not obscure the destination or change the saved value

#### Scenario: Contrast and keyboard navigation

- **WHEN** the analyst uses light, dark or forced colors
- **THEN** interactive controls remain distinguishable from ordinary text and keyboard focus remains visible
