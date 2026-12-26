<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## SOCStash

The SOC Analysts clipboard manager on steroids.

**SOCStash** is a browser plugin that acts as a security analyst's smart clipboard:
it captures event values straight from your SIEM and turns them into actionable query data,
so you can juggle multiple investigations in parallel stashes with ease.
Switching alerts should never mean losing your work.

[Documentation for analysts and developers](docs/index.md)

### Why SOCStash?

SOC analysts face constant, urgent interruptions that force them to switch between alerts mid-analysis,
where every switch risks losing gathered context. The result: repeated information-gathering, slower resolution,
and inconsistent analysis notes.
SOCStash eliminates this context loss by holding your captured event fields in organized,
isolated stashes, ready when you return.

SOCStash stores investigations in your Firefox profile. Treat copied values and exported files as sensitive.

### Who it's for

- **SOC analysts** (primary audience): juggling high alert volumes across SIEM platforms,
  working primarily in the browser. Built for anyone who loses context when an urgent alert
  interrupts an ongoing investigation.
- **SOC engineers** (secondary audience): aggregated, anonymised usage insights without actual
  alert content provide evidence for which investigations recur, informing dashboard and enrichment improvements.
- **SOC managers and leads** (tertiary): analyst efficiency and future cost avoidance,
  with data confinement guaranteed by design.

See [vision](docs/explanation/vision-and-mission.md), [mission](docs/explanation/vision-and-mission.md#mission),
and [audience](docs/explanation/audience.md) for the full picture.

## Core Functionality Outlook

- **Store values during analysis:** Keep any variable values you collect
  while investigating an alert as your working context, saved as you go.
- **One-click capture:** Hold Ctrl and click a highlighted field. No manual copy/paste required.
- **Parallel investigation stashes:** Store context per alert in isolated, domain-grouped stashes.
  Switch between cases without losing state.
- **Self-managing context:** Stashes expire automatically after a configurable time.
  Pinning enables you to keep them indefinitely.
- **Stash at a glance:** Review and manage all captured values in the browser's sidebar.
- **Values to queries:** Saved query templates get pre-filled with available stash values.
  Copy with one click for an actionable search.
- [Investigation notes](docs/how-to-guides/write-investigation-notes.md) follow captured fields as they change.
- [Analysis templates and bookmarks](docs/how-to-guides/write-an-outcome.md) help assemble reports.
- [Capture assistance](docs/how-to-guides/configure-capture-assistance.md) uses local statistics.

## Constraints

The project is currently in an MVP state.

- Firefox supports [field capture in Kibana](docs/how-to-guides/use-stash-workspace.md#capture-a-kibana-field)
  in Discover, Alerts and Timeline.
- [Query templates](docs/how-to-guides/use-query-templates.md) support KQL, Lucene and ES|QL literals.
- MVP keeps future portability for Chromium based browsers, as well as other query languages, SIEM
  and EDR tools in mind for every architectural and design decision.
- MVP strictly isolates core functionality from browser code, for potential reuse in a desktop,
  non-browser-based application.

## Roadmap

Planned scope, milestones, and open requirements can be found
in the [requirements documentation](docs/reference/requirements.md).

## Tech Stack

C# on .NET 11 with Blazor WebAssembly, packaged as a Manifest V3 browser extension.

- Choices and versions: [Tech stack reference](docs/reference/tech-stack-reference.md)

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request,
and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- Questions and usage help: see [SUPPORT.md](SUPPORT.md)
- Security vulnerabilities: do not open a public issue. Follow [SECURITY.md](SECURITY.md).

## License

SOCStash follows the [REUSE specification](https://reuse.software/).
Files carry SPDX metadata directly or via sidecars and [REUSE.toml](REUSE.toml), and the full license texts
can be found in the [LICENSES](LICENSES/) directory.

- Source code: EUPL-1.2
- Documentation: CC-BY-SA-4.0
- Configuration: CC0-1.0

The extension bundles 32 unchanged SVG symbols from the sprite in
[lucide-static 1.95.0](https://www.npmjs.com/package/lucide-static/v/1.95.0).
The [upstream notices](src/SOCStash.Browser.Firefox/wwwroot/icons/lucide-notices.txt)
cover Lucide (ISC) and icons derived from Feather (MIT). Both the sprite and
notices ship locally with the extension.
