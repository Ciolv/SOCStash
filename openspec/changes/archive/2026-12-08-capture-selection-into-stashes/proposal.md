<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Why

Analysts can enable a Firefox site today, but cannot yet save evidence or resume a separate investigation
without losing context. This slice turns the delivered activation boundary into the first usable analyst workflow.

## What Changes

- On the configured Firefox ESR baseline, enable a synthetic fixture through the existing toolbar flow using a
  supported scheme-and-host pattern. With the sidebar closed, select and label a value into stash A.
- Open the native sidebar, create and activate stash B, and capture a different value. Switch back to A, restart
  Firefox in the same profile, and verify that A is still active and both stashes retain only their own pairs.
  A and B denote distinct stashes, not names the analyst must enter.
- Add a minimal stash view for listing, creating, switching, and inspecting stashes. Retain site management.
- Defer path- and query-restricted activation, automatic field detection, clipboard actions, templates, grouping,
  and sidebar startup optimization.

## Requirement Scope

The [coverage index][coverage], [main activation spec][activation], and [archived ESR evidence][esr] establish
the existing host-wide activation boundary. They do not establish product capture or stash behavior.
The [capture foundation findings][spike] demonstrate feasibility in a Developer Edition fixture, not a shipped
C# background host or proof on the ESR baseline. This proposal does not change delivered coverage.

References below point to [the requirements][requirements]. They identify the proposed slice, not conformance
claims for whole requirements.

- `CAP-02 §1–12`: Explicit selection of ordinary rendered text, including across text elements, with manual
  labeling. Full widget and form-control fidelity and declared types remain out of scope.
- `STASH-01 §1–7`: Stable identities, a flat reachable list, one active stash, independent pairs, and
  persisted slice metadata. Grouping and pin management are deferred.
- `STASH-02 §2–6`: Preserve and isolate pair sets across capture and switching. No cross-stash actions.
  Expiry under §1 is deferred.
- `STASH-03 §1–5, §7`: Initialize a first stash, switch explicitly, target capture at save, and restore the
  active pointer. No removal or expiry lifecycle or field-edit resolution (§6).
- `STASH-04 §1–4, §6–7`: Sidebar creation activates an empty unnamed stash with feedback. No URL ownership
  exception, open-edit handling (§5), or dedicated creation shortcut.
- `USE-01 §1–9, §11–14`: Native, rehydrating, live stash view for the included controls and ordered,
  selectable pairs. Full action set, grouped layout, clipboard behavior, and large-list performance (§10)
  are not claimed.
- `CAP-01 §1, §5–6, §13–14`, `BIND-01 §1–12`: Reuse current authorization and host-only coverage without
  broadening execution or changing grant behavior.
- `BIND-02 §1–6, §9–10`, `BIND-03 §1`: Keep one native sidebar, browser-owned visibility and committed
  state, narrow-width operation, and no new tab access. No clipboard binding or tab observation.

## Capabilities

### New Capabilities

- `selection-capture`: Authorized page selection, manual labeling, and durable capture into the active stash.
- `analyst-stashes`: Isolated stash lifecycle, active selection, and a native view of committed state.

### Modified Capabilities

None. The Firefox site activation contract remains unchanged.

## Impact

Shared C# application rules, Firefox content and background adapters, IndexedDB, and the Blazor sidebar.
Verification spans application tests, rendered tests, and packaged Firefox ESR in a dedicated persistent profile.
No new host scope, clipboard permission, tab permission, or runtime dependency is proposed.

[coverage]: ../../../../docs/reference/requirement-coverage.md
[requirements]: ../../../../docs/reference/requirements.md
[activation]: ../../../specs/firefox-site-activation/spec.md
[esr]: ../2026-12-07-exact-firefox-site-activation/findings.md
[spike]: ../2026-12-22-validate-firefox-capture-foundation/findings.md
