<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The read-only Firefox adapter collects strings. Shared append rules own validation and storage.

## Goals / Non-Goals

Preserve one pair per deliberate action and keep top-level discovery bounded. No automatic extraction,
site profiles shipped with the extension, cross-origin access or column-header guessing.

## Decisions

- Prefer live selection offsets for text controls. Document selection alone misses those offsets.
  For ranges including controls, interleave selected text and current visible control values.
  Exclude passwords, hidden fields and file inputs. Leave ordinary ranges to the browser.
- Keep type data optional in existing requests for older callers. Normalize only the category and
  preserve the source spelling. An absent declaration gets the unknown category.
- Feed nearby labels and declarative selectors into the bounded walk. Rank structural rules
  ahead of explicit associations and proximity last. Accept direct siblings or one wrapper level.
  Suppress ambiguous or multi-field targets instead of picking an arbitrary value.

## Risks / Trade-offs

- A page may expose invalid selectors or ambiguous labels. Ignore unusable rules and use the standard scan.
- Arbitrary custom widgets may hide their value in inaccessible trees. Only rendered top-level DOM is in scope.
