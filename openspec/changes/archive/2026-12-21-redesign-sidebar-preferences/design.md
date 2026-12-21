<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Home already hosts a StashPanel and ResumeSettings. StashPanel owns group, language and retention state.
A separate options document would need its own observers and draft lifecycle.

## Goals / Non-Goals

Preserve the current commands and ownership of data while separating investigation and management visually.
Leave query adapter behavior, syntax highlighting, and host permissions unchanged.

## Decisions

- Keep one sidebar component tree. Home selects the active view and exposes it through the main element.
  Hide inactive sections from both layout and assistive technology to avoid recreating editors on navigation.
  TemplatePanel can request its settings page through a callback.
- Provide one navigation list. Stack it before content on compact screens and display it beside content when wide.
  Use the available width rather than assuming Firefox runs on a desktop-sized screen.
- Share CSS variables and local symbolic SVG icons across components. Use the system color scheme with explicit
  overrides on the sidebar root. Store only an allowlisted appearance choice locally in the extension origin.
  Avoid changing the versioned domain settings transfer format for a view preference.
- Keep menu destinations keyboard reachable with visible focus, Escape dismissal and return navigation.
  Preserve existing localized notices, including shortcut activation and permission recovery.

## Risks / Trade-offs

- Hidden content may interfere with keyboard focus. Test rendered visibility and keyboard transitions.
- Old tests assume every setting is immediately visible. Navigate explicitly and retain workflow assertions.
- Storage may be unavailable. Retain a usable sidebar with system appearance as the fallback.

## Migration Plan

Ship the UI with System selected for existing installations. Reverting the sidebar ignores the optional local choice.
