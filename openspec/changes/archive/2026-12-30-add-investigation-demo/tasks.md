<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Tasks

## 1. Training surface

- [x] 1.1 Cover the generic form, case routes, alert grouping and result fields in Firefox workflows.
- [x] 1.2 Serve fixed loopback resources and synthetic investigations using the existing visual style.
- [x] 1.3 Guide analysts through the demo and update the Firefox integration steps.

## 2. Verification

- [x] 2.1 Check layouts, keyboard access and capture, run project checks and record limitations.
- [x] 2.2 Obtain independent review of the inventory, rendered examples and tests.

## Evidence

- Firefox keyboard navigation through all nine views and states at 196 and 610 px in dark appearance
  and 320 and 990 px in light appearance. No horizontal overflow. Long IDs wrap in narrow tables.
- Independent review covered both Practice states, both cases, the attachment grid, open details and all
  three results views. Fixed duplicate keyboard choices by leaving alert field association to the Kibana profile.
- The demo workflow checks captures with the production detector, background dispatch and local store.
  Browser APIs are simulated. The guide covers installed controls, native prompts and transfers manually.
- Independent keyboard checks at 320 px in dark appearance confirmed reload on a detail link and wrapping
  with a longer German navigation label.
- The demo is English only. No live tenant, signed package or translated sidebar was tested by these checks.
