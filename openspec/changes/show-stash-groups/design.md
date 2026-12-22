<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The switcher already derives a section for every stash.

## Goals / Non-Goals

Keep group identity legible at narrow widths. Leave URL actions and membership unchanged.

## Decisions

Reuse the section label including collision suffixes. Use a native disclosure for a unique alias
so keyboard users can inspect its pattern without a pointer. Avoid duplicating an already visible pattern.

## Risks / Trade-offs

An extra line can increase row height. Wrap long names and limit the change to the expanded switcher.
