<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The capture script renders candidate rectangles in a shadow tree above arbitrary websites.
CAP-03 forbids injecting stylesheets or changing page-owned elements.

## Goals / Non-Goals

Keep target geometry and pointer behavior intact. Leave detection, capture forms and status messages unchanged.

## Decisions

Style only the existing overlay rectangles. Use the sidebar's green accents and a thin contrasting edge,
leaving the center transparent to protect text contrast. Respect the site's color scheme when declared
and fall back to the browser preference. Website storage belongs to the site, so the content script
must never read the sidebar's local storage key there. Preserve the browser's forced-color adjustment.

## Risks / Trade-offs

Sites may render mixed backgrounds or omit a scheme. The contrasting edge helps on both light and dark
surfaces. Keep all styling independent of the number of detection passes.
