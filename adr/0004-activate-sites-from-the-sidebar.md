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

[`BIND-01`](../docs/reference/requirements.md#bind-01-firefox-binding) now requires exact
registration. On Firefox 153.8.0 ESR, the literal query and query-wildcard registration fixtures
were exact in the tested cases. The broad fallback ran on rejected new documents and is excluded.

The one-shot probe rejected a stale document ID after a full navigation and rejected injection
after host access was removed. It did not reject a URL change made with `history.replaceState`
because the document ID was unchanged. Do not activate path- or query-constrained entries through
that mechanism until the URL and document can both be bound at execution. Keep unverified entries
inactive rather than broadening execution or changing the allowlist grammar.

The sidebar choice still needs a first-use Firefox binding decision. Under `BIND-03`, the sidebar
cannot discover the active tab URL before the host grant. The spike supplied known fixture origins
and did not exercise discovery of an ungranted current site.
