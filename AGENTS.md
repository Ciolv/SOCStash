<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Start with the task

- Find owners and tests in the [code map](docs/reference/code-map.md). Read relevant `openspec/specs/` scenarios
  and the applicable workflow in `.agents/skills/`. Clarify unresolved requirements before assuming.
- Propose new features in OpenSpec first. Follow approved `tasks.md`, align specs with code, validate OpenSpec
  and run project tests. Archive only with explicit approval.
- Consult the [vision](docs/explanation/vision-and-mission.md) and [stack](docs/reference/tech-stack-reference.md).
  Follow Diátaxis in `docs/`. Record architecture decisions in `adr/`.
- Update affected guides in the same change as user-visible behaviour or developer commands.
  Refresh screenshots when the steps they illustrate change. Use safe fixture data and descriptive alt text.

## Keep behaviour in one place

- Search by behaviour, message key or command. Inspect callers and extend existing implementations before
  adding helpers or components. Keep distinct policies explicit. Update the map when owners or tests move.
- Follow Uncle Bob's Clean Code and hexagonal architecture with vertical slices.
  Enforce inward dependencies with ArchUnitNET, covering new slices in the same change.
- Put rules and use cases in `SOCStash.Core` (C#), reusable Razor controls driven by data and callbacks in
  `SOCStash.Browser.Common`, host composition and interop in `SOCStash.Browser.Firefox`.
  Prefer C#. Use TypeScript for DOM, extension APIs and browser timing constraints.
- Practice Detroit-school TDD. Use xUnit with controlled time and test adapters for rules, bUnit for Blazor,
  Vitest for TypeScript and Playwright with deterministic fixtures for rendered workflows.

## Design for analysts

- WCAG 2.2 AA takes precedence. Adapt GNOME hierarchy, progressive disclosure and consistent navigation
  to the Firefox sidebar. Prioritize active investigations, query templates and captured fields.
- Keep frequent actions one click away. Place configuration and infrequent management in Preferences.
  Scope menus to application, stash or field. Preserve keyboard access, visible focus, meaningful labels
  and discoverable alternatives to hover and double-click.
- Localize text. Check compact layouts with long translations at narrow, medium and wide widths.
  Reuse colours, typography, spacing and symbolic icons. Respect system appearance and user overrides.
  Check contrast, focus, wrapping and interaction in light and dark themes.

## Before committing

- Limit code and Markdown lines to 120 characters. No semicolons or em dashes in docs.
  Include REUSE-compatible SPDX identifiers. Run pre-commit before every atomic commit.
- Use scoped Conventional Commits with description and body, up to 80 characters per line.
  Present commit messages in fenced Markdown blocks.
