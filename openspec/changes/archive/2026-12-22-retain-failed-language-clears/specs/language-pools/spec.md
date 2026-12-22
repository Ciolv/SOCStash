<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADDED Requirements

### Requirement: Preserve retries during a settings write failure

If a stash clear and its normal retry write both fail, the extension SHALL retain the pending
invalidation in available extension-origin storage under LANG-04 §5.

#### Scenario: Settings write fails as well as stash cleanup

- **WHEN** the sidebar reopens after both failures and eligibility has returned
- **THEN** the invalidated choice remains ineffective while the clear is retried
- **AND** recovery removes obsolete retry metadata without touching unrelated settings
