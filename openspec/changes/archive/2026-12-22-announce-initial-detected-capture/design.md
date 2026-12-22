<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The background already returns the committed stash label and an `initialized` flag for detected captures.
Manual capture uses that flag but the detected path chooses its message by status alone.

## Goals / Non-Goals

Provide one accessible confirmation for both pointer and keyboard capture. Keep existing storage and timing.

## Decisions

Choose a dedicated localized message only for a saved pair with `initialized` set.
Use the existing single substitution pass so literal placeholder text in a key, value or stash label survives.

## Risks / Trade-offs

The combined message is longer. Reuse the wrapping status surface and keep the creation notice first.
