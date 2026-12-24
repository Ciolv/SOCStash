<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox discovery measurements

The `Kibana dense virtualized results` workflow in `tests/playwright/workflows/detected-capture.spec.ts`
renders 70 rows by 32 columns. A clipped viewport exposes 20 rows by 10 columns in the middle.
To compare both versions, load each detector separately in a fresh page with the same fixture in
headless Firefox. Allow layout to settle and measure seven calls to `detectCandidates()` on separate
animation frames. The first call includes cold discovery. Counts below are unique visible fields.

| Scan            | Main 0e0ef21 (ms) | Fields on main | Revised (ms) | Fields after change |
| --------------- | ----------------- | -------------- | ------------ | ------------------- |
| First           | 51                | 0              | 45           | 57                  |
| 2               | 52                | 0              | 46           | 175                 |
| 3               | 51                | 0              | 39           | 200                 |
| 4               | 55                | 0              | 26           | 200                 |
| 5               | 52                | 8              | 28           | 200                 |
| 6               | 102               | 0              | 20           | 200                 |
| 7               | 102               | 0              | 24           | 200                 |

These observations apply to the fixture on the shared runner. The browser test requires at least
100 usable fields in 50 ms in a majority of samples. It also checks all 200 expected values with
a fixed clock, separately from timing. Vitest verifies the independent 500-candidate limit.

In a separate isolated Firefox run all seven scans found 200 fields in 18–37 ms. The full capture
suite measured 32–46 ms for 89–200 fields and 45 ms for 59 candidates in the generic fixture.
The generic fixture recorded 597 ms of browser layout before timing discovery. Under concurrent
builds the generic fixture reached 51 ms and a cold grid scan yielded no fields. Synchronous DOM
operations and process scheduling can consume time between deadline checks. The 5 ms reserve reduces
the risk of overruns but cannot guarantee a wall-clock limit under arbitrary contention.
