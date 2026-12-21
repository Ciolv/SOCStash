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
- GNOME Human Interface Guidelines
- WCAG 2 (takes precedence over GNOME HIG)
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
