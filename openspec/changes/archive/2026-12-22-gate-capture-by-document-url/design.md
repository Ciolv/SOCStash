<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Firefox grants access by host. Existing allowlist entries can additionally specify the port,
path and query. The same document can move between matching and nonmatching routes.

## Goals / Non-Goals

Support constrained sites in top-level HTTP and HTTPS documents. Never inspect page content,
detect fields, capture or display extension UI on an unauthorized route. Keep frames excluded.

## Decisions

Register an isolated URL checker on authorized hosts. Use the same script for document-bound
dispatch into open tabs. The background reads the current top-level frame, applies the shared
matcher and checks permissions. Only a matching document can load capture tools.
The checker compares the authorized address with the current address before capture work.
A mismatch invalidates listeners, drafts and UI. Navigation events trigger reassessment.
Keep fragments outside the match and preserve query case. Recheck authorization before writes.

## Risks / Trade-offs

The checker can see URLs on other routes of a configured host. It must not read page content.
Activation may briefly wait for the background after a route change. Safety takes priority.
A failed registration or injection disarms the affected scope until explicit recovery.
