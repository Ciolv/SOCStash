<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The code map distinguishes active references from historical OpenSpec proposals.
The requirements and coverage pages use short identifiers and Markdown reference links.

## Goals / Non-Goals

Provide actionable local diagnostics in one read-only command. Avoid checking external websites and
archived proposals whose paths describe historical code.

## Decisions

- Use the repository SDK and a pinned Markdown parser to distinguish links from fenced examples.
- Index the repository once, resolve headings and check inline source and test paths in the code map.
- Derive requirement identifiers from the documents that define them. Reuse existing validation tools for
  licence metadata and OpenSpec rather than maintaining a second implementation.

## Risks / Trade-offs

Anchor rendering can differ between hosts. Follow GitHub conventions and document deliberate exclusions.
