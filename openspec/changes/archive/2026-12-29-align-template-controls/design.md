<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The UI reference defines manual recovery and JSON transfers. The panels still use different markup for the same
work. Keep Razor controls portable per ADR 0001 and verify workflows with synthetic data per ADR 0005.

## Goals / Non-Goals

Reuse established controls and keyboard behaviour. Preserve file validation, eligibility, feedback, Notes
lifetime and bookmark storage. Search, completion, Markdown preview, placeholder choices, import review and
template deletion already share components or use the designated implementation.

## Decisions

| Surface and state            | Existing caller and control       | Decision and Firefox comparison             |
| ---------------------------- | --------------------------------- | ------------------------------------------- |
| Query import and export      | OutcomePanel, JsonTransferActions | Check strict reader, rejection and retry    |
| Query editor and warning     | TemplatePanel, Save and Cancel    | Extract EditorActions, retain Save anyway   |
| Analysis editor              | TemplatePanel, EditorActions      | Reuse, compare order, wrapping and focus    |
| Bookmark URL and rename      | TemplatePanel, EditorActions      | Test submit, invalid input and Cancel       |
| Bookmark add and list        | OutcomePanel, template-action     | Reuse styles and check narrow icon rows     |
| Analysis append or overwrite | TemplateChoices, site-actions     | Reuse bordered actions and check Cancel     |
| Notes rejected copy          | OutcomePanel, ManualCopy          | Test Close, selection, focus and stale text |
| Notes insert list            | EvidenceChoices, MenuAction       | Share icons and borders, check Escape       |
| Notes save failure           | TemplatePanel, template-action    | Reuse Retry styling and verify focus        |

The shared native file reader already rejects malformed UTF-8 before parsing and clears the input for retries.
Leave document parsing and review policy in C#. Keep transient results on CAP-07 and recovery next to the caller.

## Risks / Trade-offs

Native form validation could bypass existing localized feedback. Keep validation with the bookmark owner.
Protect the distinction between query warnings and normal saves by passing the extra warning action as content.
