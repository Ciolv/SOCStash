<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Delete stash already uses a native modal. Other confirmations share buttons but allow competing interactions.
USE-01 and ADR 0001 place presentation in Common and host integration in Firefox.

## Goals / Non-Goals

Keep each explicit decision in focus without changing storage, Undo eligibility or silent retention processing.

## Decisions

Extract the native dialog behaviour from Delete stash into ConfirmationDialog. Reuse DeleteActions for
destructive buttons and retain custom context inside the dialog. Keep one review for all imports because
a conflict decision can turn an addition into a replacement. Preserve existing labels and validation.

| Surface and state                  | Reference and decision                  | Firefox comparison               |
| ---------------------------------- | --------------------------------------- | -------------------------------- |
| Clear plain or grouped             | StashPanel Delete stash, share modal    | Keep or remove sections, Undo    |
| Reference and Undo warning         | StashPanel clear, share warning shell   | Read Notes impact, Escape        |
| Duplicate edit                     | StashPanel clear, focus Discard         | Error, retry and focus           |
| Managed site, group and pool       | Home, GroupSettings reuse prompt        | Check target and usage           |
| Query and language deletion        | TemplatePanel, extend prompt            | Export alternative and cancel    |
| Analysis removal                   | OutcomePanel, extend prompt             | Template name and focus          |
| Overwrite Notes                    | OutcomePanel, reuse dialog              | Append, overwrite and cancel     |
| Bookmark removal                   | BookmarkPanel, reuse DeleteConfirmation | Identify link and cancel         |
| History removal and reset          | CaptureDashboard, reuse prompt          | Row and bulk scope               |
| Remove stash URL                   | StashPanel, reuse DeleteConfirmation    | Check URL and cancel             |
| Retention shortening               | StashPanel, reuse modal                 | Cancel or accept possible expiry |
| Settings and statistics imports    | ImportReview, reuse dialog              | Stale previews and errors        |
| Groups, sites and template imports | ImportReview, reuse dialog              | Conflicts and keyboard access    |
| Stash and section removal          | Existing native dialogs                 | Preserve warnings and focus      |

## Risks / Trade-offs

Long reviews require scrolling and visible actions. Check keyboard access and wrapping at narrow widths.
Background writes can change the target while a modal is open. Retain existing stale-state checks.
