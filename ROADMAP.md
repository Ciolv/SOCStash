<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# SOCStash roadmap

See the [requirements map](docs/reference/requirements.md#implementation-status) for what works today.
The ideas below have no scheduled release. Numbers refer to the original wishlist.

## Local workflows and compatibility

- **Edit history.** Restore an earlier field value. Decide how long to retain old values and how to erase them.
- **Browser support (54).** Evaluate a Chromium extension with equivalent capture and sidebar workflows.
- **SIEM adapters (55–56).** Explore Splunk, Microsoft Defender and Sentinel using the
  [adapter contract](openspec/specs/query-adapters/spec.md) and shared conformance tests.

## Proposals requiring a separate data-handling review

SOCStash currently keeps [usage history](docs/reference/capture-statistics.md) in the Firefox profile.
Alert names, hostnames, notes and template text can identify people or organizations.
Removing captured values or delaying a transfer cannot guarantee anonymity.

- **Synchronization and reporting (41–43).** Explore account-based settings sync and optional reporting of
  template usage, alert names, base URLs and counts to a configured service.
- **Companion application (44–46).** Help SOC engineers review recurring queries by alert, rule or site
  and identify opportunities for dashboards.
- **Model assistance (47–50).** Explore analyst-requested report drafts from notes and evidence, and query
  suggestions using placeholders. Evaluate local and external providers separately.
- **Enrichment tools (51–53).** Explore a companion that summarizes query patterns and offers reusable
  searches to analyst tools through the Model Context Protocol.

Before proposing any transfer, define the fields, destination, consent, access controls, retention and deletion.
See [future integrations](docs/explanation/architecture.md#future-integrations).
