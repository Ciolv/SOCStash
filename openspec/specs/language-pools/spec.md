<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Language Pools Specification

## Purpose

Share registered query languages across URL groups and let analysts override the inherited choice per stash.

## Requirements

### Requirement: Manage local pools and defaults

The extension SHALL validate trimmed unique pool names, registered members and defaults under LANG-01 and LANG-02.
It SHALL save a pool with its default and remove deleted pools and their assignments together.

#### Scenario: An automatic default becomes ambiguous

- **WHEN** a second member is added after a sole member was selected automatically
- **THEN** the analyst must explicitly choose a default before saving

#### Scenario: A language is withdrawn

- **WHEN** a pool contains an unavailable language
- **THEN** reconcile it before rendering, report removals and retain the pool and its assignments

### Requirement: Assign and transfer pools

The extension SHALL save optional pool IDs on configured groups and review settings imports under LANG-03.

#### Scenario: Unavailable languages during group import

- **WHEN** a referenced pool contains unregistered languages
- **THEN** name the pool and missing languages before confirmation
- **AND** explain that groups will still import without these languages, even if none remain

#### Scenario: Name collision

- **WHEN** an imported pool has a new ID but shares a saved name after ID updates
- **THEN** require a choice to skip or replace the local definition while retaining its ID

#### Scenario: Settings changed during review

- **WHEN** saved settings change before confirmation
- **THEN** rebuild the review and require fresh confirmation

### Requirement: Derive the effective language

The extension SHALL offer registered pool members, or the union when unassigned, and prefer an eligible
stash override to a live pool default under LANG-04. Choices SHALL leave expiry unchanged.

#### Scenario: The assigned pool is empty

- **WHEN** a pool loses its last member
- **THEN** disable the selector, explain why and clear invalid overrides even on inactive stashes

#### Scenario: Reset an override

- **WHEN** an analyst resets a stash override
- **THEN** use the current pool default or show that there is no default

### Requirement: Retry failed override cleanup after reopening

When local storage is available Firefox SHALL remember failed override clears across sidebar sessions under LANG-04 §5.

#### Scenario: The language becomes eligible after a failed clear

- **WHEN** a sidebar reopens after a failed clear and the pool contains the old language again
- **THEN** the stale override remains ineffective and cleanup is retried

#### Scenario: An override changes before retry

- **WHEN** the current override differs from the failed value and is eligible
- **THEN** the new choice is retained

### Requirement: Preserve retries during a settings write failure

If a stash clear and its normal retry write both fail, the extension SHALL retain the pending
invalidation in available extension-origin storage under LANG-04 §5.

#### Scenario: Settings write fails as well as stash cleanup

- **WHEN** the sidebar reopens after both failures and eligibility has returned
- **THEN** the invalidated choice remains ineffective while the clear is retried
- **AND** recovery removes obsolete retry metadata without touching unrelated settings

### Requirement: Show registered labels in the pool overview

The saved pool overview SHALL show each member and default by its registered display label under LANG-01 and LANG-02.

#### Scenario: An analyst reviews a saved default

- **WHEN** a pool has Kibana Query Language as its default
- **THEN** the member list and default both display Kibana Query Language without requiring a hover

### Requirement: Identify failed automatic override clears

The sidebar SHALL identify the affected stash and language for each failed automatic override clear under LANG-04 §5.

#### Scenario: Several invalid overrides cannot be cleared

- **WHEN** automatic clears fail for named and unnamed stashes
- **THEN** each failure identifies the stash by name or fallback number and gives the affected language
- **AND** the invalidated overrides remain ineffective pending retry
