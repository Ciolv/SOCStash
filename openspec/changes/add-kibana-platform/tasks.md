<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Built-in query formats

- [x] 1.1 Specify PLAT-01 and PLAT-02 in requirements and reconcile CAP-03 with the profile scenarios.
- [x] 1.2 Test duplicate and incomplete registrations and check all three Elastic formats in QueryAdapterTests.
- [x] 1.3 Compose validated formats in Core and verify the provider boundary with ArchUnitNET.
- [x] 1.4 Update the code map and tech stack and check the documented owners and IDs against the registry.

## 2. Kibana field capture

- [x] 2.1 Inspect Kibana and reproduce representative view structures in safe local fixtures.
- [x] 2.2 Implement scoped profiles and test precedence, fallback, ambiguity, visibility and limits in Vitest.
- [x] 2.3 Verify keyboard and pointer capture, stale rows and unchanged page behavior in browser workflows.
- [x] 2.4 Update README, guides, screenshots where needed and coverage with observed and fixture-tested scope.

## 3. Integration

- [x] 3.1 Run strict OpenSpec validation and the local .NET, unit and browser suites and record any limitations.
- [x] 3.2 Complete independent review and pre-commit checks and resolve any findings.

## 4. In-page investigation workflows

- [x] 4.1 Verify live document authorization and saved provenance after same-document navigation.
- [x] 4.2 Cover hover actions over Rule headers and verify underlying values remain selectable.
- [x] 4.3 Exclude navigation menus and verify highlights and keyboard choices against a fixture.

## 5. Declared types and query output

- [x] 5.1 Verify field declarations and missing or ambiguous markers in Kibana detection and persistence tests.
- [x] 5.2 Verify Core preserves declared types without changing values in capture tests.
- [x] 5.3 Exercise typed literals, unsafe input and per-occurrence choices for all three languages in .NET tests.
- [x] 5.4 Update requirements, verification scope and template examples and validate OpenSpec.

## Verification scope

Local checks covered the .NET solution, Vitest, the Firefox detected capture suite and selected
sidebar workflows. The wider Firefox run stopped after timeouts under load. Affected workflows
passed in serial runs. The 50 ms discovery check exceeded its budget under contention and passed
in isolation at 39 ms. Live Kibana inspection and manual searches were separate from fixture tests.

Firefox 159 retained the original sender URL after history updates in a local test extension.
A temporary build with a localhost grant and a test background script saved a pointer capture
and a later keyboard capture with their respective frame URLs. The automated persistence workflow
covers both gestures and manual selection with the production background handler, simulated Firefox
messages and real IndexedDB. No live tenant data was used in these regression fixtures.

The declared type checks cover both capture paths and template choice in Core. Firefox fixtures
exercise nested type icons, changed declarations and conflicting markup. The persistence test
checks IndexedDB metadata before using the saved state in a sidebar with a simulated clipboard.
