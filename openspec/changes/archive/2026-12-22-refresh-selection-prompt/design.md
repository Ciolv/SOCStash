<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Ctrl selection and Ctrl+Shift+X share a shadow-root form anchored to the selection.

## Goals / Non-Goals

Provide a recognizable, readable prompt while preserving CAP-02 validation, focus, cancellation and save behavior.

## Decisions

- Scope styles to the extension shadow root. Follow the site or browser color scheme like Ctrl highlights.
- Use the extension name, a single-line preview, a labeled input and distinct Cancel and Save actions.
- Measure the panel and place it below or above the selection as space allows. Bound it to the viewport
  when validation feedback changes its size.

## Risks / Trade-offs

Short viewports may require vertical scrolling inside the panel. Keep keyboard navigation available.
