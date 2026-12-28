<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The language registry owns query syntax. Each body already has a native textarea and an optional token mirror.

## Goals / Non-Goals

Offer group-scoped field names. Neither substitute captured values nor transmit sources to a remote service.

## Decisions

Share ordinal prefix filtering with manual capture. Use C# tokens and provider-specific identifier rules.
Support partial placeholders, operators and exact keys. Apply one native undoable insertion only on explicit
selection in the same editing context. Use text content and an accessible list for pointer and keyboard choices.

Share the Firefox listbox and caret measurement with Notes. Mirror the native textarea's wrapping and scroll offsets,
position the popup within the sidebar and release positioning listeners on close. Keep the manual key prompt separate.

## Risks / Trade-offs

- A slow callback may return stale suggestions. Discard changed input, selection, context or focus.
- Complex queries can be ambiguous. Suppress completions in strings and comments, preserving free typing.
