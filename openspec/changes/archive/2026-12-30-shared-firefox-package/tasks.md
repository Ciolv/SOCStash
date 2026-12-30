<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Package the Firefox app

- [x] 1.1 Add the shared C# tool and regression tests for the staging, identity and archive scenarios in the design.
- [x] 1.2 Build both variants and check their staged contents, ZIPs, checksums and output isolation.
- [x] 1.3 Document both invocations and temporary installation. Verify links with `npm run check:docs`.

## 2. Consume the development ZIP

- [x] 2.1 Exercise the generated ZIP with `npm run test:firefox:extension` and preserve the signed restart check.
- [x] 2.2 Align the browser guide, code map and ADR with the two checks and verify documented paths.
- [x] 2.3 Run .NET, browser and static checks, review changes independently and record verification gaps for the PR.

## Workflow follow-up

- Check for spec deltas, archive the tooling change and validate OpenSpec.
