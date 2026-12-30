<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

ADR 0001 assigns host CSS to Firefox. Sidebar and popup both load sidebar.css.

## Goals / Non-Goals

Preserve behaviour. Keep the checks independent of the extension runtime and unrelated build steps.

## Decisions

Pin Stylelint in tools/css. Run syntactic rules per file and resolve tokens across each HTML entry point.
Retain existing palette values, move repeated colours to the shared root and keep system colours available.

| Surface                  | Reference                        | Firefox verification             |
| ------------------------ | -------------------------------- | -------------------------------- |
| Startup and popup        | Sidebar tokens                   | Error actions and themes         |
| Menus and confirmation   | ActionMenu and DeleteActions     | Narrow, light, dark and keyboard |
| Highlighting and choices | Query editor and TemplateChoices | Syntax colours and keyboard      |

## Risks / Trade-offs

Static checks cannot infer computed scope or system contrast. Use rendered checks per ADR 0005.
