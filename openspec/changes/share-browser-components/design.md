<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0001 puts business rules in Core and host integration in adapters.

## Goals and scope

Make the same feedback and review controls available to any Blazor browser host.
Keep Firefox packaging and extension permissions unchanged.

## Decisions

Use a Razor class library with a reference to Core. A shared source folder would let controls
silently acquire Firefox dependencies. Leave scripts and components that invoke Firefox adapters
in the host. Enforce the assembly boundaries and the existing Core slice order with ArchUnitNET.

## Risks

Changing component namespaces can silently turn tags into unknown elements. Compile with warnings
as errors and run sidebar tests. Consumers must supply the icon sprite and host styles.
