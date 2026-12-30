<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

The Firefox project already owns the manifest and the script build generates its browser adapters.
ADR 0005 distinguishes fixture workflows from tests that need real Firefox extension bindings.

## Goals and non-goals

Produce one unsigned artifact for local use and native integration checks. Keep release credentials,
publishing and CI configuration out of this tool. No application screens or controls change.

## Decisions

- Expose the C# packaging tool through npm so local instructions and tests use the same entry point.
  Reuse the script build and Release publish. Select the target explicitly and default to development.
- Stage each variant under its own directory in `artifacts/packages/firefox/`. Keep the source manifest
  unchanged and preserve the existing SBOM. Package only the staged files, excluding precompressed copies.
  Normalize archive metadata and compute a SHA-256 checksum over the final ZIP.
- Load the development ZIP temporarily in a fresh Firefox profile using WebDriver BiDi. A preinstalled signed
  copy cannot prove the current package works. Keep signed restart checks separate from temporary installation.

## Risks and trade-offs

- Stale resources could ship. Check clean rebuilds and compare the archive inventory against staging.
- Temporary installs disappear on restart. Document that boundary and keep the signed profile check opt-in.
- Local rebuilds can reveal path dependence. Compare packages without claiming cross-platform reproducibility.

## Packaging acceptance scenarios

- **Default build.** After `npm ci`, run `npm run package:firefox`. The development ZIP contains
  `manifest.json` at its root with ID `socstash-dev@ciolv`. Every entry matches the staged file.
  Recompute SHA-256 over the ZIP and compare it with the adjacent checksum.
- **Production selection.** Run `npm run package:firefox -- --production`. The production ZIP uses
  `socstash@ciolv`. The earlier development package, source manifest and tracked SBOM remain unchanged.
- **Repeat build.** Add a stale file to staging and rerun the same command with unchanged inputs.
  Neither staging nor the ZIP contains that file. Compare the package bytes with the previous build.
- **Failure.** An unsupported target or missing manifest fails the command before reporting a usable package.
- **Integration.** Run `npm run test:firefox:extension` with Playwright Firefox installed and no existing profile.
  Firefox loads the freshly built development ZIP, and its sidebar application starts.
