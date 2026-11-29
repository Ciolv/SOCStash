<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0004: Activate sites from the sidebar

**Status:** Accepted for the activation surface; the exact-match injection mechanism is open.

### Context

[`CAP-01`](../docs/reference/requirements.md#cap-01-activation-on-configured-sites) requires the
extension to stay structurally inert on a document that does not match the allowlist. Analysts
still need a way to enable a new site. Firefox can grant host access more broadly than the
configured path, port, or query restrictions.

### Decision

Put **Enable on this site** in the extension-owned sidebar. The analyst can request host access
from that surface without executing extension code in the page. Do not add an in-page control
or a dormant bootstrap to unconfigured documents. Apply the allowlist and the current grant
before injecting instrumentation.

### Alternatives and consequences

- **An in-page activation control:** would be visible at the point of use, but needs code and
  UI in a document where `CAP-01` requires neither.
- **A broad content script with an in-page match check:** makes browser registration easier,
  but the guard would itself run on a rejected document. It does not meet structural inertness.

[`BIND-01`](../docs/reference/requirements.md#bind-01-firefox-binding) currently allows a wider
registration where Firefox patterns cannot express the full match. That can conflict with
`CAP-01 §1`; allowing broad host permission is not the same as allowing broad execution.
Validate pre-injection checks in Firefox for new and already-open documents, including a
document on a granted host that fails the path or query match. Reconcile the binding with the
requirement before relying on a mechanism that cannot pass that test.
