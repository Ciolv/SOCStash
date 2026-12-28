<!--
SPDX-FileCopyrightText: 2026 Ciolv
SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

STASH-10 already records one URL for each Kibana Security case. Analysts still have to rename a new
stash to recognize the case without opening that URL.

## What Changes

- Seed the optional STASH-06 name from a verified case tab during explicit STASH-04 creation.
- Leave existing names, automatic creation, URL editing and authorization rules unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analyst-stashes` uses the case title for a new stash when available.

## Impact

Firefox supplies the title from the initiating tab. Core interprets it alongside the case URL.
The existing name field and feedback carry the result without new permissions or schema versions.
