<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Documentation checks

From the repository root, use Git, the SDK selected by [global.json](../../global.json) and the OpenSpec CLI
on your path. The file-based checker restores pinned Markdig and Tomlyn packages on the first run.

```shell
dotnet run --file scripts/CheckDocumentation.cs
```

The [checker](../../scripts/CheckDocumentation.cs) fails for broken references or unreachable pages and prints the
source path and line for each. Correct those references first. When they pass, it runs
`openspec validate --all --strict` and returns that command's result.

## Scope

- Root Markdown, documentation, architecture decisions and live OpenSpec specifications use the current
  Git working tree, including new files that Git does not ignore. Archived proposals can retain historical paths.
- Local links, images and reference definitions must point to an existing file or directory with matching case.
  Markdown fragments use Markdig's GitHub heading identifiers. Use Markdown links for files and headings.
  The checker skips external URLs, raw HTML and code examples inside fenced blocks.
- Readers must be able to reach every Markdown page in `docs/` from the [documentation index](../index.md)
  by following Markdown links within `docs/`. Link a new page from a related guide that readers can already reach.
  Inline links and reference links both work. Directory links, images, unused reference definitions and links
  from outside `docs/` do not count. A group of pages that link only to each other fails the check.
- Inline code filenames in the [code map](code-map.md) must match a source or test path or suffix.
  Qualify ambiguous names with their directory. The generated allowlist validator is exempt.
- Requirement references such as CAP-07 must match heading identifiers in [requirements](requirements.md),
  [workflow requirements](outcome-workflows.md) or [statistics](capture-statistics.md). A future range
  ending in an ellipsis and `n` is a planning placeholder.
- PNG screenshots belong in one category below `docs/images/`. The checker verifies the shared annotation
  in [REUSE.toml](../../REUSE.toml) and the [licence text](../../LICENSES/CC-BY-SA-4.0.txt). Run the repository
  REUSE hook for full licence validation.

## Regression examples

Run the following command to exercise the parser in memory. Examples include missing links, headings,
images, source files, requirement IDs and screenshot licence coverage alongside valid references.
Navigation examples cover indirect links, isolated cycles and pages mentioned only in code or image links.

```shell
dotnet run --file scripts/CheckDocumentation.cs -- --self-test
```
