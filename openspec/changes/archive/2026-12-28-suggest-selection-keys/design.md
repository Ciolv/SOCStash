<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

The selected value may have no field name. Existing keyboard and save semantics must survive lookup failures.

## Goals / Non-Goals

Offer retained keys in the active URL group. Exclude captured values, unrelated groups and page-derived guesses.

## Decisions

Host the combobox and list in one closed shadow tree. Accept trusted input, discard superseded responses and
withdraw the list on group or stash changes. Recheck a choice before inserting it. Bind no inferred key.
Escape closes the list first. Enter saves the typed name unless a highlighted choice is being accepted.

## Risks / Trade-offs

Closed shadow content is unavailable to page locators. Exercise native interactions with the closed tree and
inspect component markup only in an isolated test adapter.
