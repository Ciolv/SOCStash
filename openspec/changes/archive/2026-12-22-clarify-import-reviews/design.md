<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Both reviews use the same group merge plan. Pool validation already supplies one-based entry numbers to Groups.

## Goals / Non-Goals

Keep both reviews faithful to the planned result and expose diagnostics before confirmation.
Leave storage, validation rules and the transfer format unchanged.

## Decisions

Use the group selected by the merge for each row so the label and pool describe the same record.
Pass duplicate details through the full Preferences error response and format them with the existing localized
pool message. This keeps validation in one place and translation in the view.

## Risks / Trade-offs

Malformed pools also fail validation. Keep the existing section error when the validator supplies no conflict.
Render imported values as text to preserve punctuation and avoid treating input as markup.
