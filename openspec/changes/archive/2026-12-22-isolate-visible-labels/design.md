<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The browser includes option text in the rendered text of some enclosing labels and includes transparent text.
Removing the value string from the key could also erase legitimate words in the caption.

## Goals / Non-Goals

Separate captions and values without altering page nodes or changing association precedence.
Leave the existing value reader and key normalization rules intact.

## Decisions

Read plain captions directly. For composite captions, walk visible text in order and skip control subtrees.
Reject over-budget captions rather than using partial keys. Keep the existing discovery deadline.

## Risks / Trade-offs

Style checks add work for complex captions. Keep them within the discovery limits and exercise the
existing performance fixture alongside nested controls.
