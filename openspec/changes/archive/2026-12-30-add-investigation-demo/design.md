<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

PLAT-02 requires matching URLs and DOM. STASH-10 saves the case root even when the analyst opens a child link.

## Goals / Non-Goals

Exercise the installed extension against synthetic documents. Exclude live services, query execution and mock settings.

## Decisions

Use Node's HTTP library and fixed routes to serve case roots and deep links after reload.
Static file serving alone cannot restore normalized URLs reliably. Reuse sidebar CSS and the extension icon.
Use ordinary HTML because these are external documents and must run independently of Blazor.
Keep capture, confirmations and CAP-07 feedback in the extension.

| Surface and states                     | Reference                      | Firefox checks             |
| -------------------------------------- | ------------------------------ | -------------------------- |
| Training page, empty and edited inputs | capture-demo.html, sidebar.css | Selection, chooser         |
| Case list, Activity and Attachments    | KibanaCase, detection.ts       | Links, titles, reopen      |
| Open and closed alert detail           | kibana-persistence.spec.ts     | Grouping, types, back link |
| Discover, Timeline and Alerts          | detection.ts profiles          | Match visible columns      |
| Instructions, closed and open          | Native details, sidebar.css    | Focus, wrap, contrast      |

Check narrow and wide layouts in light and dark themes. No new menus, modals or destructive actions.

## Risks / Trade-offs

Synthetic layouts may drift. Exercise the same pages with production detection in Playwright.
Per ADR 0005, document separate installed checks for permissions and browser-owned surfaces.
