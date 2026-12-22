<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Groups already carry language pools, retention and resume. Template sources live in IndexedDB.

## Goals / Non-Goals

Preserve standalone formats and review all effects together. Exclude investigations and browser grants.

## Decisions

Compose existing serializers and planners. Compare fresh local inputs at confirmation.
Stage template sources privately and publish their reference with the settings in one local storage write.
This avoids exposing a partially saved configuration to observers.

## Risks / Trade-offs

Staging temporarily needs extra disk space. Reject failed writes and retain the prior active library.
A profile change can require another review.
