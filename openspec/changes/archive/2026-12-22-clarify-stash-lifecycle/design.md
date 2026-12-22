<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The sidebar uses the same activity time for expiry and recency. A replacement stash can be
created without an initiating tab, even while a different investigation owns the visible URL.

## Goals / Non-Goals

Keep expiry and recency aligned. Preserve pair order and keep automatic replacements empty.
Leave manual URL edits and explicit creation unchanged.

## Decisions

Apply the existing pinned-first recency rules after a name changes. Do not introduce a second clock.
For automatic creation, leave both URL fields empty. The analyst can associate a URL later.

## Risks / Trade-offs

A renamed row or group may move. Its identity, selection and pin state persist.
An automatic stash needs an explicit URL edit before it can join a URL group.
