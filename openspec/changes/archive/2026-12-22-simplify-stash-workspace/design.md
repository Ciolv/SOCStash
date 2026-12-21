<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

StashPanel owns group, selection and draft state. Background commands apply the existing expiry and ownership rules.
The template panel already consumes the active stash. Keep both components mounted across width changes.

## Goals / Non-Goals

Provide one accessible capture target and keep management commands reachable from compact controls.
Keep immediate creation, group modes, inactive inspection, registered languages and the existing offer flow.
Exclude naming prompts on creation, new search algorithms, URL matching changes and persisted UI state.

## Decisions

- Use an expandable grouped switcher instead of a native select to retain inspection and group navigation.
  Keep activation separate from inspection and preserve each stash identity when rows reorder.
- Group secondary controls behind localized disclosure buttons. Preserve keyboard traversal, Escape dismissal,
  editor interruption rules and focus recovery after destructive confirmations. Keep Copy all near fields.
- Supply the active language selector as a fragment in the template heading to keep its command in StashPanel.
  Use CSS for responsive placement so resizing does not replace editors or duplicate IDs.
- Use the existing localized New stash action immediately for STASH-04. The sample name form in the prototype
  would add an interruption and conflict with first-use and creation scenarios.

## Risks / Trade-offs

- A hidden action may receive focus after a command. Restore focus to a visible trigger or reopen its disclosure.
- Existing browser tests assume every control is visible. Open disclosures deliberately and verify target identity.
- Long localized names and URLs can force horizontal overflow. Test narrow widths and keep full labels accessible.

## Migration Plan

Ship with sidebar styles and sibling changes. Reverting the presentation needs no storage migration.
