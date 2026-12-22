<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The [spike](../2026-12-22-validate-firefox-capture-foundation/findings.md) exercised a path-specific registration,
a host-wide query fallback, and one-shot dispatch to already-open fixtures. It did not establish
query-pattern equivalence, document identity under navigation, or behavior on the minimum supported build.
[ADR 0004](../../../../adr/0004-activate-sites-from-the-sidebar.md) fixes the activation surface, not the mechanism.

## Goals / Non-Goals

**Goals:** Make execution authorization exact at the Firefox boundary and make unsupported, denied, and failed
activation distinguishable to the analyst.

**Non-goals:** Add a permissive bootstrap, silently change allowlist syntax, or claim that a fixture smoke test
qualifies a production deployment.

## Decisions

1. **Keep grants and execution separate.** A user action requests only the optional host access needed for the
   entry. Persist entry intent independently of active status. Derive a plan from current entries and grants.
   Approve automatic registration only for a class of patterns whose browser matcher is equivalent to the
   allowlist matcher. Do not extrapolate equivalence from one successful fixture.
2. **Evaluate exact document-bound dispatch.** Use extension-owned metadata to compare a URL before execution.
   Verify the candidate can identify the authorized top-level document and bind execution to that same
   document at the required time. Test tab replacement and same-document URL changes explicitly. A
   tab-ID-only URL check followed by injection is not sufficient. A guard inside a content script is too late.
   If a class cannot be covered safely for both existing and future documents, leave those entries visible
   and inactive. Report the coverage gap for product review rather than redefining valid syntax.
3. **Reconcile from persisted intent and current grants.** Keep derived registrations nonpersistent.
   Serialize reconciliation so an older activation cannot restore registration after removal or revocation.
   Revoke pending dispatch, remove obsolete registrations, and tear down affected instrumentation in
   already-authorized documents without broad cleanup injection. Account for overlap before releasing a grant.
4. **Separate rules from browser plumbing.** Keep activation decisions testable without Firefox. Keep the
   Firefox APIs in the TypeScript adapter, and use the sidebar for localized entry controls and feedback.
   Reuse synthetic fixture probes for native verification, not the experimental C# host.

## Risks / Trade-offs

- **Browser matching semantics vary by entry class.** Verify path and query wildcards, escaping, case, host
  and subdomain boundaries, ports where applicable, and ignored fragments. Default to inactive for unproven forms.
- **Navigation and grant changes can race dispatch.** Test hostile ordering on deterministic fixtures, with
  both a positive control and an observation of script entry. Silence alone does not demonstrate inertness.
- **Native automation may miss browser-owned behavior.** Use direct checks on the supported Firefox baseline
  for cases tooling cannot drive, particularly the real permission prompt. Record the build and method.

## Migration Plan

There is no production activation state to migrate. Do not reuse the spike's broad registration in production.
Reconcile stale registrations during startup. Update `BIND-01` and record the selected mechanism and any
unsupported classes in ADR 0004 after the native evidence is available.
