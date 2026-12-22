<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The background already validates records and suppression but sends details through the page capture port.

## Goals / Non-Goals

Keep consent and keyboard access. Leave core matching, retention and storage unchanged.

## Decisions

- Bind a dedicated sidebar port to its Firefox window. Keep record identity in the background and recheck
  the active tab, document, URL, permission and token on acceptance. Broadcasting could expose other windows.
- Keep an eligible event pending up to 15 seconds for a sidebar connection. Opening a sidebar alone creates
  no new event. Dismiss on switch, navigation, timeout, suppression or disconnect.
- Place a compact localized banner near the sidebar header with normal tab order, Escape and shared theme tokens.
  Remove the page banner and its keyboard handling altogether.

## Risks / Trade-offs

Closed sidebars can miss expired offers. This avoids disrupting the analyst's page or opening new UI.
Reject stale actions even when asynchronous checks race navigation.
