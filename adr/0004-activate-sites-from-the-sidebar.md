<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0004: Activate sites from Firefox extension controls

**Status:** Accepted for activation surfaces. [ADR 0006](0006-check-document-urls.md)
supersedes the restriction on URL checks for constrained entries.

### Context

[`CAP-01`](../docs/reference/requirements.md#cap-01-activation-on-configured-sites) requires the
extension to stay structurally inert on a document that does not match the allowlist. Analysts
still need a way to enable a new site. Firefox can grant host access more broadly than the
configured path, port, or query restrictions.

### Decision

Put **Enable on this site** in the Firefox toolbar popup and entry management in the sidebar.
Opening the popup supplies temporary `activeTab` access to learn the current tab's site without
the `tabs` permission. A separate confirmation requests optional persistent host access.
Neither action executes extension code in the page to discover the site. Do not add an in-page
control or a dormant bootstrap to unconfigured documents.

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

The sidebar can request access for a known configured entry. It does not discover new sites from
tabs because `BIND-03` does not grant sidebar interactions temporary access to the active tab.
