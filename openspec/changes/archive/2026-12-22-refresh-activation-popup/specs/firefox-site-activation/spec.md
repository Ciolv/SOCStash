<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Spec Delta

## ADDED Requirements

### Requirement: Accessible toolbar activation popup

The Firefox toolbar popup SHALL follow the sidebar appearance preference, default to the system theme,
and provide visible localized names, keyboard focus and textual feedback for site activation and sidebar access.

#### Scenario: Enable a supported site

- **WHEN** an analyst opens the popup on an eligible site
- **THEN** the site pattern wraps without exposing the current path or query
- **AND** the analyst can enable the site or open the sidebar by keyboard
- **AND** the popup announces the result of an activation attempt

#### Scenario: Unsupported site or missing translation

- **WHEN** the current tab cannot be enabled
- **THEN** the popup explains why and keeps activation disabled
- **AND** the sidebar action remains available with a visible fallback label even if a translation is missing
