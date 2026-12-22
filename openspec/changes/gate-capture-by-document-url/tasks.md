<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Authorization

- [ ] 1.1 Cover narrow grants, path and query matching, ports, overlapping entries and revocation.
- [ ] 1.2 Separate checker registration from full document authorization on startup and in open tabs.
- [ ] 1.3 Bind capture, shortcut and resume decisions to the current authorized document.

## 2. Capture lifecycle

- [ ] 2.1 Check the current URL synchronously before page interaction and asynchronous callbacks.
- [ ] 2.2 Verify route changes, delayed authorization, interruption and teardown in Firefox workflows.

## 3. Documentation and verification

- [ ] 3.1 Update CAP-01, BIND-01, site guidance and requirement coverage.
- [ ] 3.2 Run project tests, formatting and OpenSpec validation.
