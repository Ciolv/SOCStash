<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Start with the task

- Find owners and tests in the [code map](docs/reference/code-map.md). Read relevant `openspec/specs/` scenarios
  and the applicable workflow in `.agents/skills/`. Clarify unresolved requirements before assuming.
- Propose new features in OpenSpec first. Follow approved `tasks.md`, align specs with code, validate OpenSpec
  and run project tests. Archive only with explicit approval.
- Check the [requirements map](docs/reference/requirements.md#implementation-status) before proposing changes.
  Define each requirement once in that file. When syncing specs, update its scenario links and implementation
  status in the same change. Keep one concise row per ID. Record detailed verification in tests and the PR.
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

## Reuse UI patterns

- Read [UI patterns](docs/reference/ui-patterns.md) before assigning or starting UI work.
  Follow [Plan and review UI changes](docs/how-to-guides/review-ui-changes.md). In the OpenSpec design or work plan,
  list each affected surface and state, including secondary menus, dialogs and destructive paths.
  Name the closest caller and component for each.
- Prefer reuse, then extension, then extraction of a shared control. Explain why a new pattern is necessary.
  Update the reference and its examples when adding or changing reusable controls.
- Open each listed state in Firefox and compare it with its reference. Record evidence and gaps per surface in the PR.
  For significant UI changes, have an independent reviewer check the inventory and rendered results before submission.

## Design for analysts

- WCAG 2.2 AA takes precedence. Adapt GNOME hierarchy, progressive disclosure and consistent navigation
  to the Firefox sidebar. Prioritize active investigations, query templates and captured fields.
- Keep frequent actions one click away. Place configuration and infrequent management in Preferences.
  Scope menus to application, stash, section or field. Preserve keyboard access, visible focus, meaningful labels
  and discoverable alternatives to hover and double-click.
- Localize text. Check compact layouts with long translations at narrow, medium and wide widths.
  Reuse colours, typography, spacing and symbolic icons. Respect system appearance and user overrides.
  Check contrast, focus, wrapping and interaction in light and dark themes.

## Before committing

- Limit code and Markdown lines to 120 characters. No semicolons or em dashes in docs.
  Include REUSE-compatible SPDX identifiers. Run pre-commit before every atomic commit.
- Use scoped Conventional Commits with description and body, up to 80 characters per line.
  Present commit messages in fenced Markdown blocks.
