<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0006: Check document URLs before page interaction

**Status:** Accepted. Updates the registration decision in [ADR 0004](0004-activate-sites-from-the-sidebar.md).

### Context

Firefox grants access by scheme and host. A history update can keep a document ID while replacing
its path or query. Analysts need capture to follow those transitions in an existing tab.
The strict registration boundary in ADR 0004 prevented enabling entries with these restrictions.

### Decision

Register a small isolated checker on the top-level documents of explicitly configured and granted
hosts. It can compare URLs and coordinate authorization without reading page content.
The background verifies the frame, original pattern and grant before enabling capture tools.
Each interaction and deferred callback checks the authorized route synchronously.
Leaving a route withdraws listeners and overlays. Returning requires fresh authorization.
The background verifies the current frame and grant again before committing a capture.

Firefox can keep the injection URL in `MessageSender.url` after a same-document navigation.
Use it to check the origin. Treat the URL observed by the content script at capture time as
an expectation. Require the current top-level frame of the sending tab to have the sender's
document ID and that exact URL, including query and fragment. Apply the allowlist and current
host permission to that route and repeat the check just before the transaction. Record the
browser frame URL as the source for both selected text and detected fields.

### Consequences

The checker can see URLs on other paths and ports of the configured host. Those routes receive
no field detection, prompts or capture. A missing or delayed authorization can delay activation.
Unconfigured hosts remain outside the registered scope. The existing permission and allowlist
formats continue to work across restarts.
