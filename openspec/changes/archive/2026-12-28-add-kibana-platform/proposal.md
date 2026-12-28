<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Add Kibana platform support

## Why

SOCStash already quotes Elastic literals, but its registry directly consumes one provider and its
capture profiles are empty. Analysts need to capture visible Kibana fields without retyping the keys.

## What Changes

- Define PLAT-01 and PLAT-02 in [requirements](../../../../docs/reference/requirements.md).
- Validate built-in output registrations as a unit and extend the existing conformance tests.
- Ship declarative profiles for Discover, Alerts and Timeline through the CAP-03 detection path.
- Reconcile the original empty profile list with the first shipped platform under CAP-03 §14.
- Preserve capture after in-page navigation, keep fields available beneath transient grid controls
  and exclude navigation menus.
- Preserve explicit Kibana field declarations and render safe numeric and Boolean template literals.

## Capabilities

### Modified Capabilities

- `query-adapters` validates registration across providers and uses declared types for Elastic output.
- `detected-pair-capture` resolves visible Kibana fields on authorized routes and retains generic fallback.

## Impact

Core capture, templates and languages, Firefox detection, architecture and workflow tests,
user guides and developer references.
This adds no permission, external dependency, storage migration or query execution.
