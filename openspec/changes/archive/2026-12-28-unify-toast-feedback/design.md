<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar uses Blazor and the page uses an isolated content script, including with the sidebar closed.

## Goals / Non-Goals

Give both surfaces the same interaction rules. Keep confirmations, field validation and recovery controls distinct.

## Decisions

- Keep toast lifetimes local to the view. Reuse the sidebar undo behaviour for shared results.
- Keep activation status and retry guidance visible inline in the toolbar popup, even when site access is unavailable.
- Persist only the website corner in local settings and include it in the Appearance transfer.
- Announce results politely. Use alerts for urgent failures. Dismissal must not change the stored result.

## Risks / Trade-offs

Separate rendering environments require tests on both surfaces. Exercise rapid input, keyboard access,
narrow layouts, overflow and reopening the sidebar.
