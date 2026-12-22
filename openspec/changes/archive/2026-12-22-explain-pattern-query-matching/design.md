<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar can explain a pattern before requesting host access. CAP-01 describes the case
where a live URL includes a query, but checking that condition would require browsing context.

## Goals / Non-Goals

Provide accessible feedback without inspecting tabs, changing the entry or blocking submission.
Keep validation and unsupported activation messages separate.

## Decisions

Use the existing explicit pattern parser on the draft. Announce a localized explanation
associated with the input and clear it for shorthand, invalid drafts or a trailing wildcard.
The hint applies even when the current tab has no query.

## Risks / Trade-offs

A trailing wildcard can broaden matching. Describe that effect without recommending it
unconditionally or changing what the analyst typed.
