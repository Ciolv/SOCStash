<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Architecture decision records

These records explain why SOCStash chose a design, what alternatives were considered, and
what remains to be verified. The [architecture overview](../docs/explanation/architecture.md)
explains how the decisions fit together.

1. [Use hexagonal architecture and vertical slices](0001-hexagonal-architecture-and-vertical-slices.md)
2. [Coordinate commands in the background](0002-background-coordinates-commands.md)
3. [Store the active-stash pointer with stashes](0003-store-active-stash-with-stashes.md)
4. [Activate sites from Firefox extension controls](0004-activate-sites-from-the-sidebar.md)
5. [Separate browser workflow tests from Firefox binding tests](0005-separate-workflow-and-firefox-binding-tests.md)
6. [Check document URLs before page interaction](0006-check-document-urls.md)
