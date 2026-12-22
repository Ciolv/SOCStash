<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Firefox ESR background qualification

Mozilla Firefox 153.8.0 ESR loaded an unsigned test variant of the published SOCStash XPI with
the product ID `socstash@ciolv`, the product event page, and the product sidebar configuration.
The test variant added the [capture foundation fixture](../2026-12-22-validate-firefox-capture-foundation/findings.md)
listeners and managed payload under a separate runtime directory. The listeners were exercised by
the fixture options tab with the native sidebar closed. The fixture did not replace production activation code.

The dedicated profile accepted the package from its extensions directory. Only that profile disabled
signature enforcement and used a one-second background idle timeout. Marionette drove the fixture
button and quit Firefox gracefully. A second Firefox process reopened the same profile without
reinstalling the package. The extension remained active, and the probe passed again.

The event page returned one instance ID before waiting for idle suspension and a different ID when
the commands woke a cold event page. That instance loaded the managed runtime on demand. Append
then select wrote one pair to A, while select then append wrote one pair to B. Both ended with B active
and no changes to the other stash. The second command ordering reused the woken runtime.

This qualifies on-demand managed dispatch as a candidate on the configured ESR baseline. It does not
verify the production capture commands, storage schema, or analyst workflow.

## Production IndexedDB adapter

Packaged ESR 153.8.0 ran the production .NET command exports and IndexedDB adapter. A test-only
driver called the adapter with overlapping append and select commands in both orders. Append before
select wrote only to A. Select before append wrote only to B. The final pointer was B. A concurrent
read observed the committed creation.

Separate test packages held a create-and-activate transaction open after its write request succeeded,
or held its reply after the transaction completed. In both cases Firefox suspended the event page
and rejected the pending reply. The next read came from a different event-page instance.

| Interruption                               | Recovered state                             |
| ------------------------------------------ | ------------------------------------------- |
| Before transaction completion              | A remained the only stash and stayed active |
| After transaction completion, before reply | A and B existed, and B was active           |

The probes did not change production rules or exercise disk failure.

## Packaged analyst acceptance

The production SOCStash 0.1.0 package ran in Mozilla Firefox 153.8.0 ESR. A dedicated persistent
profile accepted the unsigned XPI under profile-local settings. A loopback-only synthetic HTTP
fixture was addressed as `http://fixture.test/` via the test profile's proxy to keep the default
port in the site pattern. The product toolbar discovered `http://fixture.test/*` and Firefox
showed the native optional host permission prompt. Marionette drove all checks.

1. With the sidebar closed, capture `alpha-123` under `event.first` into the initial stash.
   The page confirmed Stash 1 as the destination and the sidebar stayed closed.
2. Open the native sidebar and create Stash 2. Capture `beta-456` under `event.second` and
   select Stash 1 again. The sidebar showed only `alpha-123`.
3. Quit Firefox and start a new process with the same profile and installed extension. Before
   selecting another stash, assert Stash 1 is active and contains only `alpha-123`. Select
   Stash 2 and assert that it contains only `beta-456`.

This verifies the supported host-wide, ordinary-text workflow. It does not qualify other capture
paths, constrained site patterns, large-stash performance, or general Firefox binding conformance.

## Authorization and view controls

Separate packaged ESR runs checked a site with no allowlist entry and a site newly loaded after
activation. The native sidebar showed the empty initial stash even without any host grant. An
already-open authorized document captured after the shortened idle interval without opening the
sidebar. On a newly loaded matching document the label prompt opened. Removing the entry in the
sidebar or revoking its grant dismissed that draft without reload. A later selection did not open a
prompt on either the now-unauthorized existing document or a subsequent navigation. The only pair
in the stash was the one saved before invalidation.

The deterministic rendered tests checked modifier latching, keyboard activation, cross-element
selection, oversize and key validation, dismissal, duplicate and unconfirmed results, and rejection
of scripted gestures. The sidebar fixture used two narrow views and verified that both saw a
committed creation and a reopened view rehydrated it. These tests complement the packaged checks.
