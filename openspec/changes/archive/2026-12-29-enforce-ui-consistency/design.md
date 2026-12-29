<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0001 keeps reusable Razor controls in Common. ADR 0005 distinguishes component behaviour from Firefox layout.
The existing menu check samples the first item, so later actions can diverge undetected.

## Goals / Non-Goals

Enforce reuse and keyboard access with the existing runners. Leave production markup, commands and styles unchanged.

## Decisions

- Check dependencies of compiled callers on shared components with ArchUnitNET.
- Test the accessible name, description, focus request and safe cancellation of DeleteConfirmation with bUnit.
- Check Razor source for private copies of shared wrapper classes and inline styles with Vitest.
- Compare visible action rows with the stash menu in Firefox, including their icons and destructive colours.
  Check keyboard reachability and distinguish the safe alternative in the Delete sub-stash dialog.

## Risks / Trade-offs

Component extraction may change direct dependencies. Update the ownership checks when the composition changes.
A source check only recognizes literal markup. Firefox checks the rendered result without storing pixel baselines.
