<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Home has its own popover and CSS for shortcuts. The sidebar already has a localized action group with
keyboard routing and responsive placement. ADR 0001 keeps the shared Razor presentation in Common.

## Goals / Non-Goals

Align shortcut presentation and keyboard access. Preserve shortcut IDs, order, destinations and saved drafts.
Leave preference categories as navigation with hints and current-page state. Page capture and toolbar popup
controls run outside the sidebar with independent lifetimes.

## Decisions

| Surface and state          | Reference caller | Decision                 | Firefox comparison                 |
| -------------------------- | ---------------- | ------------------------ | ---------------------------------- |
| Application menu open      | EvidenceList     | Reuse ActionMenu popover | Focus, resize, Up, Down and Escape |
| Management shortcuts       | StashPanel       | Reuse MenuAction         | Icons, text and destination        |
| Preferences shortcut       | StashPanel       | Reuse separator          | Group boundary and navigation back |
| Capture assistance heading | GroupSettings    | Reuse text heading       | Align with page titles when narrow |

Keep the shortcut data in PreferenceNavigation. The existing trigger immediately precedes the popover.
Reuse the section menu positioning and command dismissal to avoid a second keyboard handler.

## Risks / Trade-offs

- Long labels may wrap after resizing. Compare against stash action rows at narrow, medium and wide widths.
- Focus can be lost when navigating between views. Test keyboard dismissal and shortcut activation.
