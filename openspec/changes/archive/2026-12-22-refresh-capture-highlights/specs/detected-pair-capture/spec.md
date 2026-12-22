<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## MODIFIED Requirements

### Requirement: Present bounded read-only highlights

The extension SHALL provide extension-owned highlights under `CAP-03 §1–2, §6, §9, §13, §15` for this slice.

#### Scenario: Modifier and changing viewport

- **WHEN** the analyst holds the capture modifier without starting a selection
- **THEN** eligible pairs in the viewport are highlighted and the page is not mutated or scrolled
- **AND** updates and geometry follow the referenced limits, and releasing the modifier removes highlights

#### Scenario: Authorization ends

- **WHEN** access is absent, revoked, or the document is no longer authorized
- **THEN** detection, overlays, and pending capture are stopped without requiring a reload

#### Scenario: Light and dark investigation pages

- **WHEN** an analyst holds Ctrl on a page with eligible pairs
- **THEN** rounded green outlines with a contrasting edge identify targets without covering their contents
- **AND** pointer gestures reach the page beneath the outlines

#### Scenario: Forced colors

- **WHEN** the system forces a color palette
- **THEN** outlines use system colors and retain a visible boundary around eligible targets
