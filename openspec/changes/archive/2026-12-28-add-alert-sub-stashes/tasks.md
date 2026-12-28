<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Evidence model

- [x] 1.1 Model sections and associations, test stable identity, sharing, unlink and relink in Core.
- [x] 1.2 Implement removal, clear choices, suppression and Undo with transaction regression tests.
- [x] 1.3 Document ownership and persistence in the code map and requirements.

## 2. Alert association

- [x] 2.1 Verify automatic and manual source routing with Kibana and ambiguous document fixtures.
- [x] 2.2 Replace alert name editing with captured rule attribution, test statistics and grouping settings.
- [x] 2.3 Update capture assistance documentation with verified source and fallback examples.

## 3. Sidebar

- [x] 3.1 Implement section controls, field details, transfers and grouped copy with interaction tests.
- [x] 3.2 Verify drag and keyboard actions, Undo and clearing choices in rendered workflows.
- [x] 3.3 Update analyst guides and illustrations with grouped fields and accessible alternatives.

## 4. Evidence reuse

- [x] 4.1 Add Notes bindings and list macros, test rename, deletion, reference identity and analysis expansion.
- [x] 4.2 Contextualize Notes and query choices, test grouping and document placeholders.

## 5. Integration checks

- [x] 5.1 Run .NET, architecture, Vitest and Firefox suites and record any limitations.
- [x] 5.2 Review the integrated change independently and validate OpenSpec strictly.

## Verification

All 481 .NET tests including 24 architecture checks and 373 Vitest tests passed locally.
The first Firefox run passed 154 of 162 workflows. Targeted reruns passed all affected workflows
after fixture and UI corrections, including two consecutive vertical navigation checks.
Firefox used local fixtures. Native extension lifecycle and permissions remain outside this coverage.

## Workflow follow-up

- Sync and archive before opening a PR targeting main.
