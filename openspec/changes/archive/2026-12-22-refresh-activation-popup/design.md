<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The popup runs outside Blazor and needs a direct user gesture for permissions.

## Goals / Non-Goals

Reuse the sidebar visual language and retain native buttons. Keep existing permission scope and site management.

## Decisions

Load sidebar styles and local Lucide symbols directly. Apply the saved appearance before querying the active tab.
Use the packaged translation fallback and show the actions once their labels are ready.
Keep permission requests inside the activation click handler.

## Risks / Trade-offs

Storage can fail, so default to system colors. Long origins and translations need wrapping and visible focus.
