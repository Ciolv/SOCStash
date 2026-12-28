<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Context

Firefox already checks the active tab and its grant. Kibana composes its document title from the
case name and application breadcrumbs. STASH-10 uses the case root for ownership.

## Goals / Non-Goals

Identify newly created investigations without prompting. Keep automatic creation independent of tabs.
Do not synchronize later title changes or request additional access.

## Decisions

Pass the authorized tab title to the existing creation transaction. Core checks the case URL, removes
the breadcrumb suffix and applies the STASH-06 length limit before saving the initial name.
Existing names and URL owners remain authoritative. Do not retain the raw title in the stash.

## Risks / Trade-offs

A loading page or unfamiliar breadcrumb format may lack a usable title. Use the existing numbered
fallback in that case. No extra page reads or case API calls are required.
