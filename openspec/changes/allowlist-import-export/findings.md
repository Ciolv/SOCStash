<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox ESR verification

Tested the Release publish as a temporary XPI in two isolated Firefox 153.8.0 ESR profiles on Linux.
Firefox was offline during the file operations. WebDriver opened the packaged sidebar document in browser windows.

- The source imported `https://alerts.example/*` and `https://alerts.example/A?X=1`.
  The downloaded JSON matched the seed document, including query case and both inactive patterns.
- The empty destination imported two sites without a permission prompt. A second open view updated without reload.
  The host-wide entry offered Grant access. The constrained entry stayed inactive with an explanation.
- Selecting the same file again reported zero imported, zero skipped and two duplicates.
- After closing Firefox and reinstalling the temporary XPI on restart with extension storage retained,
  the destination restored both entries and their inactive states.

The temporary installation checks storage across browser restarts. It does not test signed add-on installation.
The rendered Playwright workflow separately exercises keyboard export and simulated access recovery at 196 px.

## Integration checks

Strict OpenSpec validation, 138 .NET tests and 109 Vitest tests passed. One existing stash-retention assertion
timed out with three Playwright workers. All 47 workflows passed with one worker and unchanged timeouts.
