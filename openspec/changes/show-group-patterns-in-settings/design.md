<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

A unique alias alone hides the site affected by a settings action under GRP-03 §2–5.

## Goals / Non-Goals

Only presentation and tests change. Keep the compact labels and disclosure in the investigation switcher.

## Decisions

Use the saved pattern, never a stash URL. Render a single suffix even when aliases collide.

## Risks / Trade-offs

Long patterns need to wrap at the minimum sidebar width. Verify the narrow layout.
