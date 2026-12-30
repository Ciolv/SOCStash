<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

<!-- markdownlint-disable-next-line MD033 -->
# <img src="src/SOCStash.Browser.Firefox/wwwroot/icons/socstash.svg" width="40" alt=""> SOCStash

The SOC Analysts clipboard manager on steroids.

**SOCStash** is a Firefox extension for security analysts. It captures event values from your SIEM
and fills in search queries using those values. Keep a separate **stash** of fields, notes and links
for each investigation so you can pick up where you left off after an interruption.

![SOCStash with an active investigation, query template editor and preferences](docs/images/user/overview.png)

## Get started

SOCStash is an unpublished MVP for **Firefox 153.8.0 or later**. Use a dedicated test profile with synthetic data.

1. [Build from source](docs/tutorials/build-and-run.md) with Node.js 24 LTS and the .NET 11 SDK.
2. [Load the temporary extension](docs/how-to-guides/run-browser-tests.md#build-a-firefox-package)
   in Firefox. A restart removes it. Permanent installation requires a signed package.
3. [Serve the local demo](docs/how-to-guides/check-firefox-integration.md) and
   [capture your first field](docs/tutorials/first-investigation.md). You can try it without a SIEM account.

**Check the active stash before capturing.** All windows in a Firefox profile share one capture destination.
Changing tabs or inspecting another stash leaves that destination unchanged.

## Investigate an alert

- [Capture a field](docs/how-to-guides/use-stash-workspace.md#capture-a-kibana-field) by holding **Ctrl** and
  clicking an outlined value. For other text on an enabled page, select it and press **Ctrl+Shift+X**.
- [Organize related alerts](docs/how-to-guides/organize-captured-fields.md) in sub-stashes.
  [Pin a stash](docs/how-to-guides/keep-an-investigation-stash.md) to keep it beyond the idle period.
- [Fill a query template](docs/how-to-guides/use-query-templates.md) with captured values.
  Review the copied query in a private scratch note before running it in your SIEM.
  SOCStash formats KQL, Lucene and ES|QL literals locally.
- [Write notes](docs/how-to-guides/write-investigation-notes.md) that follow changes to captured fields.
  [Use analysis templates and bookmarks](docs/how-to-guides/write-an-outcome.md) to assemble a report.

Field detection depends on visible labels and layouts. Supported Kibana views include Discover, Alerts,
Timeline and Security Cases. Results vary by view and Kibana version. The browser tests use synthetic fixtures.
SOCStash does not execute queries or verify them against your index mappings. Chromium is currently unsupported.

## Privacy and permissions

SOCStash stores investigations in your Firefox profile. Unpinned stashes normally expire after 180 idle minutes.
For configured URL groups, [capture assistance](docs/how-to-guides/configure-capture-assistance.md) starts with
automatic capture and local usage counts enabled. Deleting a stash leaves those counts in place.

Read [Privacy and data handling](PRIVACY.md) before granting site access. Treat copied data, saved URLs,
exports and statistics as sensitive.

## Project and development

- [Documentation for analysts and developers](docs/index.md)
- [Vision and mission](docs/explanation/vision-and-mission.md) and [audience](docs/explanation/audience.md)
- [Requirements and planned work](docs/reference/requirements.md)
- [Tech stack](docs/reference/tech-stack-reference.md) and [architecture](docs/explanation/architecture.md).
  The extension uses C# on .NET 11, Blazor WebAssembly and Manifest V3.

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

The extension bundles SVG symbols from the sprite in
[lucide-static 1.95.0](https://www.npmjs.com/package/lucide-static/v/1.95.0).
The [upstream notices](src/SOCStash.Browser.Firefox/wwwroot/icons/lucide-notices.txt)
cover Lucide (ISC) and icons derived from Feather (MIT). Both the sprite and
notices ship locally with the extension.
