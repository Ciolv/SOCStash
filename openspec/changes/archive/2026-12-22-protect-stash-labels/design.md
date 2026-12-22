<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The sidebar and capture replies both render the same localized fallback. IndexedDB commits the
whole stash snapshot in one transaction. Existing snapshots only store the creation number.

## Goals and non-goals

Keep duplicate custom names, identity, pairs and pin state intact. Preserve activity sorting per
STASH-01 §5–6 and STASH-06 §9. STASH-06 §7 protects pair ordering within the stash.

## Decisions

Resolve collisions in the shared application after a command, before serializing its response.
Check the localized fallback against the set of trimmed custom names. If occupied, advance the existing
counter until free and persist the new fallback number separately. Reply numbers and offers use
the same allocation. A missing override means the original creation number still applies.
Checking the whole snapshot also handles legacy collisions and changes in Firefox language.

## Risks and trade-offs

A conflict consumes a number and can introduce gaps. This keeps the replacement stable even after
the conflicting name disappears. Read-only offers project the result without committing changes.
