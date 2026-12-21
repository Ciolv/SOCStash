<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar currently resolves clipboard writes from committed stash pairs and uses delegated browser events
to separate single clicks from edits. Retain the existing delay and identity checks in this pipeline.

## Goals / Non-Goals

Support field actions in the existing virtualized sidebar. Keep bulk copy, templates and storage unchanged.

## Decisions

- Pass the selected component through the existing clipboard path. Reading rendered labels could corrupt
  whitespace and truncation.
- Keep one active contextual menu, bound to the stash and sequence. A menu per row would increase the cost
  of long stashes. Route its commands through existing edit and deletion handlers.
- Use container width for field layout. The adjacent template pane can limit available row width even on
  a wide monitor.

## Risks / Trade-offs

- Native double-click timing varies. Keep USE-02 §6 and exercise both clicks and editor entry in browser tests.
- A menu can be clipped by paint containment. Place it outside contained content or in the browser top layer.
- Existing expectations about clicking either field change. Update USE-02 and behavioral tests together.
