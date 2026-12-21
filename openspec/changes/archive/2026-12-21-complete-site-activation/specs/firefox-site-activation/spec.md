<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Apply one site pattern language

Managed sites SHALL use the same CAP-01 §3–5 expansion for manual entry and import. The extension
SHALL match paths and queries literally except for wildcards, independently of registration support.

#### Scenario: Add a bare host

- **WHEN** an analyst adds a bare host from the sidebar
- **THEN** the browser receives one permission request covering the two expanded origins
- **AND** the analyst can manage each resulting entry independently even after denial

#### Scenario: Compare a constrained pattern

- **WHEN** the pattern is `https://*.example.org/a*b?case=Blue*`
- **THEN** `https://example.org/a/b?case=Blue#x` matches but `https://example.org/ab?case=blue` does not
- **AND** the matching result alone cannot authorize an injection

### Requirement: Restore registration and open documents

Firefox SHALL replace stale script definitions even if their IDs are current. When a grant returns
it SHALL dispatch to eligible open documents using BIND-01 §9 without requiring a page reload.

#### Scenario: Wrong scope under the right ID

- **WHEN** a registration matches a broader host set than its current entry
- **THEN** the old registration is removed before the exact replacement is installed

#### Scenario: Grant restored from Firefox

- **WHEN** Firefox restores a saved supported site's host access
- **THEN** the current matching top-level document is activated once without a page reload
