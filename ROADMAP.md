<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# SOCStash roadmap

See the [requirements map](docs/reference/requirements.md#implementation-status) for current features and gaps.
The version labels below record the original planning sequence only. No wishlist item has a scheduled release.

## Original milestones

- **MVP** covered capture and storage (1–7), stash lifecycle (8–15), reuse of captured data (16–17),
  grouping (18–22), query templates (23–25) and language pools (26–29). It also included preferences transfer,
  browser bindings, the adapter contract and the Elastic reference adapter.
- **v1.1** grouped workflow aids (30–34). **v1.2** grouped local statistics and capture assistance (35–40).
- Cross-cutting requirements (`XC`) applied across all milestones.

## Future backlog

**Edit history** has no assigned milestone. Let analysts view and restore the last N saved values for a field
while editing it. The history limit, retention period and deletion rules remain open.

## Post-MVP wishlist

SOCStash currently keeps [usage history](docs/reference/requirements.md#stat-01-group-usage-history)
in the Firefox profile. The reporting proposals in items 42 and 43 aim to protect analysts’ identities.
Alert names, base URLs, notes and template text can identify people or organizations.
Removing captured values or delaying a transfer cannot guarantee anonymity.

Before proposing any transfer, define the fields, destination, consent, access controls, retention and deletion.
Review local and external model providers separately.
See [future integrations](docs/explanation/architecture.md#future-integrations).

### Synchronization and telemetry (SYNC v1.4)

41. Require an account to synchronize URL groups, query language pools, query templates and analysis outcome
    templates with a configured server.
42. Offer an option to send used query templates with alert names and the base URL to a backend after stash deletion.
    Batch reports at a configured time or frequency to reduce the risk of linking activity to an individual.
    SOC engineers could use these reports to identify alerts that need dedicated SIEM dashboards.
43. Offer a separate option to send local usage statistics to the configured sync backend. This would support
    synchronization across browsers and help SOC engineers analyze opportunities for enrichment.

### Standalone application (APP v1.5)

44. Give SOC engineers a standalone companion application for viewing collected query statistics.
45. Show the most frequently used queries, how often analysts use them and the associated alert or rule types.
46. Let engineers view those statistics by URL group, base URL or domain.

### LLM integration (LLM v1.6)

47. Let an analyst click a button to request a draft investigation outcome from a language model using notes
    and stash items.
48. Offer a choice of model provider, including Ollama, Anthropic and OpenAI.
49. Support Apple Foundation Models as a provider.
50. Let an analyst request a query in natural language using captured event fields. Supply template placeholders
    in place of the stored field values.

### LLM companion (COMP v1.7)

Help SOC engineers prepare reusable SIEM queries and automate alert enrichment. Reusing frequent queries
could reduce how often a model generates them and how many tokens it consumes.

51. Make the standalone application available as a tool for language models.
52. Collect statistics by rule or alert for queries actually run, including those created without templates.
53. Support the Model Context Protocol (MCP).

### Platform and SIEM support (PLAT v1.8)

54. Bring all existing SOCStash features to Chromium.
55. Support Splunk.
56. Support Microsoft Defender and Microsoft Sentinel.

The original plan paired the [adapter contract and output-format registry](openspec/specs/query-adapters/spec.md)
(`PLAT-01`) with a shared adapter conformance suite (`PLAT-nn`).
Use Elastic and Kibana (`PLAT-02`) as the reference adapter. Verify each feature in Kibana before extending
it to another SIEM adapter (`PLAT-03…n`).
