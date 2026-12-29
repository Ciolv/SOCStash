<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

# Design

## Context

Both Playwright configurations start the Blazor host on port 5255. The coverage run instruments selected workflows.
The regular suite exercises the compiled browser scripts and retains failure traces.

## Goals and non-goals

Let each independent check report failures even when another fails. Keep existing triggers and ADR 0005's
separation between CI fixtures and local Firefox binding checks. No application or UI changes are needed.

## Decisions

- Run three jobs in one workflow so every result belongs to the same revision. Linux can run static checks
  and the regular Firefox suite in isolated jobs. Keep Windows for coverage to preserve the scanner environment.
- Keep Vitest, instrumented Firefox and LCOV merging together. The scanner uses absolute workspace paths,
  so transferring reports would require rebasing them. Start analysis before a full rebuild and finish after
  checking Core and Sidebar coverage. Run Architecture without instrumentation first. Local verification
  showed the coverage tool injects a type that breaks the rule assigning every Core type to a known slice.
  Running on the original assemblies preserves that rule.
- Limit the SonarQube token to analysis steps. Skip scanner setup and submission when credentials are absent.
  Pin the scanner version to keep a long-lived cache from determining which version runs.

## Risks and trade-offs

- Extra installations consume runner time. Reuse npm's dependency cache and install Firefox only where needed.
- Hosted execution is unavailable. Validate syntax and test commands locally, then confirm hosted results
  and review required status checks when Actions resumes.
