<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Detected capture findings

## Scan timing investigation

A rendered Firefox workflow added 600 labeled controls and immediately invoked candidate discovery.
The unprimed measurement was 75 ms, exceeding `CAP-03 §13`'s 50 ms limit. In a separate diagnostic run,
forcing layout before timing discovery took 47 ms, followed by 13 ms in discovery. These are individual
observations, not a benchmark distribution, and the diagnostic does not establish compliance.

The discovery loop checks its elapsed time and truncates its work, but a synchronous browser layout call
can consume the remaining budget before control returns to the loop. The unprimed test failed in the
observed run.

The user subsequently revised `CAP-03 §13` to measure extension discovery on a layout-settled fixture
and record dirty-page browser layout separately. The original observation remains a cold-layout result,
not evidence that the revised discovery budget is satisfied in general.

A later rendered Firefox run with the revised measurement recorded 46 ms for browser layout and 7 ms
for settled discovery on the fixture. The measurement is an individual observation, not an end-to-end
latency guarantee.

Manual testing identified Firefox fingerprinting resistance as a possible cause of missing highlights.
In a headless Firefox test with that setting enabled, discovery found a candidate but the simulated
Control keydown did not reach the document, so increasing the budget did not restore highlighting.
This does not establish why the user's normal browser profile behaves differently. Reduced timer
precision can also make elapsed-time enforcement approximate.

## Packaged Firefox ESR checks

The production package ran on Firefox 153.8.0 ESR with a dedicated profile and synthetic HTTP fixtures.
The keyboard chooser captured `Source IP: 10.0.0.1`, and the existing selection shortcut saved
`alpha-123` under `Manual Field`. Both pairs remained in the active stash after a browser restart.
An unconfigured host and the formerly authorized host after removing its entry did not add pairs when
the keyboard gesture was attempted. The checks do not prove all browser or page combinations.

The profile initially inherited an artificially shortened one-second background idle timeout. In that
configuration a manual prompt closed before a two-second typing delay. Repeating the workflow with a
30-second timeout allowed it to complete. This is an observed interruption limitation, not evidence that
arbitrary background suspension preserves an open prompt.

## Automated checks

- `dotnet test --solution SOCStash.slnx --no-restore`: 48 Core, sidebar, and architecture tests passed.
- `npm run lint`, `npm run format:check`, and `npm run test:unit`: lint, formatting, and 20 unit tests passed.
- `npm run test:browser`: the TypeScript build and 19 rendered Firefox workflows passed.
- `openspec validate detected-pair-capture --strict`: the change validated successfully.
