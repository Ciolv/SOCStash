<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# sidebar-preferences Specification

## Purpose

Keep investigation data visible while making every configuration workflow reachable from the Firefox sidebar.

## Requirements

### Requirement: Application navigation

The sidebar SHALL open in the investigation workspace with a localized application menu for Preferences,
template management and managed sites. It SHALL preserve the active investigation across navigation.
The application menu SHALL follow sidebar action menu styling and keyboard navigation.

#### Scenario: Open a management shortcut

- **WHEN** an analyst selects a management shortcut
- **THEN** its preference page opens directly
- **AND** returning to the workspace keeps the same active stash unless it changed independently

#### Scenario: Navigate shortcuts

- **WHEN** an analyst opens the application menu
- **THEN** the first shortcut receives focus
- **AND** Up and Down move between shortcuts and wrap at either end
- **AND** each shortcut has a visible label and symbolic icon, with a separator before Preferences

#### Scenario: Dismiss the menu

- **WHEN** a keyboard user presses Escape inside the application menu
- **THEN** it closes and focus returns to its trigger

### Requirement: Adaptive preference categories

Preferences SHALL group appearance, stash retention, resume, groups, language pools, template management and
site access outside the workspace while keeping existing controls, validation and transfer workflows available.

#### Scenario: Browse categories in the sidebar

- **WHEN** an analyst opens Preferences at narrow or medium width
- **THEN** a category list leads to individual pages with navigation back to categories or the workspace
- **AND** the analyst can use controls by keyboard without horizontal scrolling

#### Scenario: Manage preferences at wide width

- **WHEN** the available width accommodates both navigation and content
- **THEN** category navigation remains beside the selected settings

### Requirement: Sidebar appearance

The sidebar SHALL provide shared readable green-accented surfaces, symbolic controls with accessible names and
visible keyboard focus. Appearance SHALL default to System and support locally persisted Light and Dark overrides.

#### Scenario: Firefox and the device disagree

- **WHEN** SOCStash uses System and Firefox specifies a light or dark website appearance
- **THEN** the sidebar and toolbar popup SHALL follow Firefox like the page chooser
- **AND** a fixed SOCStash choice SHALL take precedence over Firefox
- **AND** changing Firefox appearance SHALL leave the saved SOCStash preference unchanged

#### Scenario: Change website appearance in Firefox Settings

- **WHEN** the visible sidebar uses System and the analyst changes Website appearance in Firefox Settings
- **THEN** the sidebar SHALL reflect Light, Dark or Automatic without requiring focus, a reload or reopening
- **AND** this SHALL work even if Firefox does not dispatch a settings change event

#### Scenario: Shift changes

- **WHEN** system appearance changes while both SOCStash and Firefox follow the system
- **THEN** the open sidebar follows the new appearance without a reload or lost work

#### Scenario: Reopen after choosing a theme

- **WHEN** an analyst selects a fixed appearance and reopens the sidebar
- **THEN** the chosen theme applies regardless of system appearance until changed

### Requirement: Readable management records and actions

Preferences SHALL explicitly label the relationships between language pools and stash groups.
Actions SHALL remain recognizable without hovering, with localized accessible names and visible focus.

#### Scenario: Inspect pool and group settings

- **WHEN** an analyst reviews saved pools and groups
- **THEN** a pool distinguishes its languages, default language and assigned groups
- **AND** a group identifies its URL pattern and language pool
- **AND** editing and removal controls are visually distinct from record text

#### Scenario: Manage site access

- **WHEN** an analyst views managed sites
- **THEN** the site pattern, textual status and actions share a row when space permits
- **AND** long patterns and controls reflow in narrow sidebars

#### Scenario: Transfer settings and templates

- **WHEN** the analyst manages templates, group settings or sites
- **THEN** import and export controls are visually identifiable and keyboard accessible
- **AND** symbolic icons supplement actions while disabled states remain clear

### Requirement: Complete preferences transfer

General Preferences SHALL provide accessible bottom actions implementing PREF-01 with a versioned local file.

#### Scenario: Portable configuration

- **WHEN** an analyst exports after seeing the privacy warning
- **THEN** include effective appearance, full settings including unused pools, sites and all templates
- **AND** exclude investigations, temporary state and permissions even on a fresh profile

#### Scenario: Reviewed merge

- **WHEN** all four sections validate
- **THEN** preview changes, duplicates, skips, conflicts, override losses, site access and immediate expiry
- **AND** require conflict resolution and acknowledgement of destructive retention reductions
- **AND** preserve unrelated entries and request no permissions

#### Scenario: Safe publication

- **WHEN** the analyst confirms a current review
- **THEN** publish all sections together before effects and refresh open views with section outcomes
- **AND** require fresh review if inputs change

#### Scenario: Aborted transfer

- **WHEN** validation or saving fails or the analyst cancels
- **THEN** leave the configuration intact and announce any errors with section details where known

### Requirement: Consistent import review

All sidebar imports SHALL use one modal review with shared sections, labels and accessible errors.

#### Scenario: Review at minimum width

- **WHEN** an analyst reviews any import at 196 px
- **THEN** the actions, decisions and details wrap without horizontal scrolling and remain keyboard accessible

#### Scenario: An imported group matches a saved pattern

- **WHEN** a Groups or full Preferences import would keep a saved group with a different alias
- **THEN** the kept row identifies the saved pattern and its saved alias if present

#### Scenario: A file repeats a pool definition

- **WHEN** a Groups or full Preferences file repeats a pool ID or trimmed case-insensitive name
- **THEN** reject the file without changing settings and identify the repeated value and both entry numbers
- **AND** full Preferences identifies the affected section as `/settings/pools`

#### Scenario: Decide whether to import

- **WHEN** a preferences, statistics, managed sites, groups, query or analysis template import reaches review
- **THEN** the preview blocks background interaction until dismissed or completed
- **AND** Cancel and Escape leave saved data intact
- **AND** confirmation remains unavailable until required decisions and acknowledgements are complete
