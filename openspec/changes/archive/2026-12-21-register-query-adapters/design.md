<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The MVP table identifies an Elastic adapter. The template and language slices support KQL, Lucene and ES|QL.

## Goals / Non-Goals

Keep output decisions local and testable. Do not execute queries, detect sites or add remote configuration.

## Decisions

A language descriptor binds its label and ordinal ID to a pure formatter.
The frozen lookup rejects duplicate IDs at construction. Build the language picker labels from this lookup.
The reference adapter quotes each captured string once and rejects unsupported control characters.

## Risks / Trade-offs

The conformance suite checks literal generation, not server-side parsing.
The adapter supports whole string literals only. Syntax outside placeholders remains author-controlled.
