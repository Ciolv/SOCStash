<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

A port disconnect can outlive the Blazor document, as in URL editing.

## Goals / Non-Goals

Handle panel closure without durable draft storage. Keep live traversal and validation in their existing layers.

## Decisions

Mirror input in a sidebar-only port. Retain the expected pair values to reject concurrent replacements.
Discard the mirror on cancellation or handoff to an explicit command. Await disconnect handling before
reading the next view and keep only a failure flag in window-scoped session storage.

## Risks / Trade-offs

A browser crash can lose in-memory drafts. This change targets panel closure during a running browser session.
