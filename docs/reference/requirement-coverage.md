<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Requirement implementation coverage

[Requirements](requirements.md) defines the intended behavior. This index tracks delivered product
behavior by ID and clause, with links to the relevant OpenSpec contract and verification. A completed
change or feasibility spike does not, by itself, establish full requirement coverage.

- **Implemented** means the listed clause scope is delivered and backed by the linked evidence.
- **Partial** means only the part described in the coverage note is delivered.
- **Not implemented** means the listed behavior is outside the delivered product scope.

Unlisted IDs and clauses have no recorded implementation evidence. That is not a conformance claim.
After each OpenSpec archive, update the affected rows from implemented behavior and verification.
If the change is feasibility work only or covers no requirement, leave the coverage statuses unchanged.

## Firefox site activation

Evidence: [main activation spec][activation-spec], [archived scope][activation-proposal],
and [Firefox ESR verification][activation-evidence]. No requirement below is fully implemented as a whole.

| Requirement        | Clauses            | Status          | Coverage                                                                |
| ------------------ | ------------------ | --------------- | ----------------------------------------------------------------------- |
| [CAP-01][cap-01]   | §1–2, §5–6, §13–14 | Partial         | Exact host-wide activation, persistence, removal, and revocation        |
| [CAP-01][cap-01]   | §3–4, §7–8         | Partial         | Toolbar first-use activation and sidebar entry management               |
| [CAP-01][cap-01]   | §9–12              | Not implemented | Allowlist import and export                                             |
| [BIND-01][bind-01] | §1–3               | Implemented     | Firefox MV3, no install-time host grants, and native toolbar grant flow |
| [BIND-01][bind-01] | §4–12              | Partial         | Exact host-wide registration and reload-free lifecycle on Firefox ESR   |
| [BIND-02][bind-02] | §1–3, §5–6         | Partial         | Native sidebar and persisted state for site management only             |
| [BIND-02][bind-02] | §7–8               | Not implemented | Clipboard binding                                                       |
| [USE-01][use-01]   | §1–14              | Not implemented | The existing site-management panel is not the stash view                |

Path- and query-constrained entries can be saved but remain inactive. Registration alone does not
prove exact reload-free activation of already-open documents. Capture and stash workflows were out of
scope for the activation slice.

[cap-01]: requirements.md#cap-01-activation-on-configured-sites
[bind-01]: requirements.md#bind-01-firefox-binding
[bind-02]: requirements.md#bind-02-firefox-sidebar-and-clipboard-binding
[use-01]: requirements.md#use-01-stash-view-in-the-browser-sidebar
[activation-spec]: ../../openspec/specs/firefox-site-activation/spec.md
[activation-proposal]: ../../openspec/changes/archive/2026-12-07-exact-firefox-site-activation/proposal.md
[activation-evidence]: ../../openspec/changes/archive/2026-12-07-exact-firefox-site-activation/findings.md
