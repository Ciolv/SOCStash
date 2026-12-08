<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

See [proposal.md](./proposal.md) for scope. The Blazor sidebar already reads committed snapshots.
The pair list is a sibling of the stash list, and site management owns the page heading.
Both panels share the existing sidebar stylesheet.

## Goals / Non-Goals

**Goals:** Make ownership clear in visual layout and DOM order without changing interaction semantics.

**Non-Goals:** Introduce an independent expansion state, new UI dependencies, or a new settings surface.

## Decisions

1. **Keep details inside the keyed stash row.** Render pairs or the empty message from the same
   stash snapshot as its summary, after metadata and outside the selection button. Keep recent-activity
   sorting and the current selection command. A separate detail region keeps ownership ambiguous.
2. **Use two labelled sections.** Put Stashes first. Group the site form, feedback, and entry list
   under a compact Managed sites heading. Use selectable, wrapping body text for patterns. Let status
   and actions wrap inside each entry rather than forcing everything onto one line.
3. **Distinguish state from focus.** Use native controls, visible keyboard focus, a textual Active
   indicator for the stash, and a localized Enabled label for an active site. Preserve other site
   statuses and identify the target pattern in accessible names for repeated actions. Use separators
   and spacing instead of color alone to communicate grouping.
4. **Preserve full text access within the current slice.** Keep pairs selectable and preserve current
   wrapping rather than introducing ellipses without a full-copy action. The existing ellipsis and
   full-copy target in `USE-01 §9` and `USE-02` remains deferred, not superseded by this change.

## Risks / Trade-offs

- Inline details can move when the active row changes or activity reorders the list. Keep stable row
  keys and check keyboard focus through switching and snapshot refresh.
- Long patterns, pair text, and translated labels can widen a group. Let text and controls wrap and
  check for horizontal overflow in the rendered fixture and at Firefox's native minimum sidebar width.
- The rendered fixture does not establish native behavior. Use the existing dedicated ESR profile
  for a targeted visual and keyboard check.

## Migration Plan

None. The change only affects presentation and can be reverted without migrating data.
