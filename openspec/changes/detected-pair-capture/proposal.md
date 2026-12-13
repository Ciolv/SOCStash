<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Proposal

## Why

Manual capture requires analysts to type a key for every value. Explicit page associations can provide a
trustworthy key for a narrower, faster capture path while retaining the existing manual flow.

## What Changes

- Detect and highlight explicitly associated, visible label and value pairs on authorized pages, and capture
  one chosen pair into the active stash without a key prompt under the applicable parts of `CAP-03` and `CAP-04`.
- Include keyboard access, authorization revocation, conflict with selection capture, and safe page interaction.
- Limit this slice to explicit associations in the top-level document. Proximity heuristics, site profiles,
  shadow roots and frames, broad table detection, and selection fidelity improvements remain out of scope.
- Permit internal spaces in manually entered and edited keys under the revised `CAP-02` and `CAP-06`.
  Preserve the selection path and make no claim of full `CAP-03` or `CAP-04` coverage.

## Capabilities

### New Capabilities

- `detected-pair-capture`: Discover explicitly associated visible fields and capture a selected pair.

### Modified Capabilities

- `selection-capture`: Permit internal spaces in manually entered keys.
- `pair-editing`: Apply the same revised key rule to edited keys.

## Impact

Firefox instrumentation, authorization, page overlays, shared capture commands, stored capture metadata,
localized feedback, and tests are affected. Compatibility with earlier data is not required. Coverage is updated
only after implementation is verified and the change is archived.
