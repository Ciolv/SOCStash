<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->
- Read relevant specifications in openspec/specs/.
- Read workflow instructions in .agents/skills/.
- For new features, create an OpenSpec proposal before implementing code.
- Implement approved changes according to tasks.md.
- Keep specifications and implementation consistent.
- Run OpenSpec validation and project tests.
- Do not archive changes without explicit approval.
- Diátaxis documentation framework (docs/)
- Architecture Decision Records in adr/
- ArchUnitNET to enforce inward dependencies
- TDD Detroit school
  - xUnit for shared application rules and use cases with controlled time and test adapters
  - bUnit for Blazor component behaviour
  - Playwright or browser-rendered workflows on deterministic fixtures.
- Design for WCAG 2.2 AA. Accessibility takes precedence over visual conventions.
- Follow GNOME Human Interface Guidelines for hierarchy, progressive disclosure and consistent navigation.
  Adapt desktop patterns to the space available in Firefox and to frequent analyst workflows.
- Prioritise the active investigation, query templates and captured fields. Keep frequent actions one click away.
  Scope menus to the application, stash or field. Move configuration and infrequent management into Preferences.
- Preserve keyboard access, visible focus, meaningful labels and a discoverable alternative to hover and double-click.
- Use compact, readable layouts that adapt to narrow, medium and wide views, long values and translated text.
- Reuse shared colours, typography, spacing and symbolic icons. Respect system appearance and user overrides.
  Check contrast, focus, wrapping and interaction in both light and dark themes.
- i18n
- Hexagonal architecture + vertical slices
- Uncle Bob Clean Code
- Code + md max line length: 120 chars
- REUSE compatible SPDX-License-Identifiers for all files
- Atomic commits
- Commit message:
  - Max line length: 80 chars
  - Conventional commits with scope
  - Description + body
  - As fenced markdown block
- No ; and — in docs
- Ask clarification questions before making assumptions
- Refer to @docs/explanation/vision-and-mission.md and @docs/reference/tech-stack-reference.md for guidance
- run pre-commit before any commit
