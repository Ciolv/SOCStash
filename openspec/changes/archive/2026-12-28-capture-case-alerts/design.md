<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Case attachment capture

## Context

The case view shares alert components with Security Alerts, but its URL includes a case ID
and selects a tab through a query parameter. Switching tabs can preserve the document.

## Goals and non-goals

Recognize attached alerts and their detail fields. Keep the existing host permission, activation,
viewport, eligibility and capture paths. Do not treat case metadata or arbitrary links as alert data.

## Decisions

- Check the current path and tab on each scan, including Kibana space prefixes and a trailing slash.
  Ignore unrelated query parameters and fragments. Reject conflicting tab selectors.
- Restrict grids to the case alerts container on Attachments. Allow Security alert details
  on Attachments and Activity, including the default case view with no tab selector.
- Reuse the built-in Security profiles for shared structures. Keep identifiers as association aids
  and capture only visible text. Keep the existing type marker checks.
- Continue to record the full current source URL on each pair under ADR 0006.

## Risks and verification

An overly broad route match can offer unintended fields. Exercise nearby routes and stale choices.
Use deterministic Firefox fixtures for pointer, keyboard, selection and persisted source data.
