<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The existing EvidenceDialog shares its field summary and dismiss action with editing workflows.
The parent provides localized labels and Core projects current memberships separately from origins.

## Goals / Non-Goals

Make it easy to compare sources and inspect exact text, preserving command behavior.
This change does not add URL navigation or change stored data.

## Decisions

Keep the native dialog, existing status symbols, theme tokens and primary action style.
Use a read-only Razor view with semantic lists and one disclosure per source.
A scrolling content area leaves the footer accessible even when multiple URLs are expanded.
Reuse the sidebar action row and primary button styles for naming forms with a secondary cancel action.

## Risks / Trade-offs

The extra disclosure step saves space while keeping URLs selectable and complete.
Verify long identifiers, translated labels, plain captures and keyboard navigation at narrow widths.
