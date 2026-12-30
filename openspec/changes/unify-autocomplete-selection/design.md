<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar already anchors suggestions at the caret and validates each choice just before insertion.
On main, CSS highlights a hovered row independently of the keyboard index, so the two can disagree.

## Goals / Non-Goals

Keep one visible and accessible selection across mouse and keyboard interaction in both editors.
Preserve existing matching, insertion, dismissal and undo rules. The inline capture picker, stored data
and site capture prompts stay unchanged. No new menu, dialog or destructive action is introduced.

## Decisions

Extend `attachCompletion` in `scripts/completion.ts`. Mouse movement and arrow keys call the same selection
function. It updates the previous and current options and the editor's active descendant. Only arrow keys
scroll the list. Using pointer movement avoids changing selection when a keyboard scroll moves a row under
a stationary mouse. Click and Enter use the existing acceptance checks for text, caret and candidate identity.

Reuse the action menu surface from `stashes.css` while keeping listbox semantics and caret positioning.
The Notes adapter supplies separate text labels and descriptions so arbitrary captured text needs no parsing.
Keep local input text in `QueryEditor` until the parent returns updated tokens. Replaying a stale value
between renders clears Firefox's undo stack.

### UI inventory

- In Notes (`NotebookPanel`), compare captures, tokens and wrapped descriptions with the sidebar menu.
- In Query source (`TemplatePanel`), check new and edited templates, including scrolled text.
- In both editors, verify idle, hover, arrow navigation, click, Enter, Escape, focus loss and undo.

## Risks / Trade-offs

Long labels can reduce visible choices. Check wrapping and scrolling at compact widths and both themes.
Revalidate candidates at acceptance to reject stale choices. Preserve free typing while no choice is active.
No migration is required. Reverting the sidebar changes restores the previous interaction.
