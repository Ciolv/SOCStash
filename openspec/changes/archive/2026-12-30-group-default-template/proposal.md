<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Analysts repeat the same manual WF-02 insertion for each investigation on a site.
A GRP-02 group can provide a consistent starting point while keeping analysts in control of existing findings.

## What Changes

- Allow an analyst to select or clear an eligible analysis template in a group draft.
- Offer only templates that work without captured fields, including live metadata, dates and `{{notes}}`.
- Initialize Notes on creation using the winning group, including when the sidebar is closed.
- On a URL change into a new group, use its default directly for empty Notes.
  Offer the existing insertion choices before changing nonempty Notes.
- Preserve manual insertion and protect unrelated notebooks, including on reselection or preference changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stash-groups` gains an optional reference to an analysis template in group settings and transfer.
- `outcome-workflows` applies the configured default at creation and on changes of URL group.

## Impact

Core resolves defaults and prepares notebook content. Firefox coordinates settings storage, URL matching,
workspace commands and the existing insertion dialog. Update group and analysis guidance, requirements,
schema validation and automated coverage. No new permissions or dependencies.
