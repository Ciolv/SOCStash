<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar uses reusable Razor controls in Browser.Common. Firefox hosts compose them and provide
platform behaviour. ADR 0005 distinguishes rendered workflows from extension integration checks.

## Goals / Non-Goals

Make reuse decisions visible before assigning UI work and make secondary interactions reviewable.
Leave product behaviour, native Firefox controls and automated test enforcement outside this change.

## Decisions

- Index controls by analyst action and link to callers, tests and safe screenshots. A second feature index
  would repeat the code map and make cross-feature reuse harder to find.
- Keep the short rule in AGENTS.md and put the example and review steps in a how-to guide.
  Design and task instructions refer to those sources so separate agents can follow the same plan.
- Reuse the design inventory in the PR. A second review form could omit conditional states.
  An independent reviewer compares the rendered evidence with each named reference for significant changes.

## Risks / Trade-offs

- Screenshots can age. Refresh changed patterns with their callers and keep the code links authoritative.
- Detailed UI checks take time. Scope the inventory to affected surfaces and their shared callers.
