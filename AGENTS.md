<!--
SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>

SPDX-License-Identifier: CC-BY-SA-4.0
-->
- Diátaxis documentation framework (docs/)
- Architecture Decision Records in adr/
- ArchUnitNET to enforce inward dependencies;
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
- Atomic commits
- Commit message:
  - Max line length: 80 chars
  - Conventional commits with scope
  - Description + body
  - As fenced markdown block
- No ; and — in docs
- Reference requirement IDs from @docs/reference/requirements.md in OpenSpec changes rather than copying them
- Before an OpenSpec proposal, check [requirement coverage](docs/reference/requirement-coverage.md).
  Verify relevant gaps against [requirements](docs/reference/requirements.md), specs and evidence, then distinguish
  delivered behavior from proposed work.
- OpenSpec proposals create a new feature branch with the proposal.
- On every OpenSpec archive, review and update [requirement coverage](docs/reference/requirement-coverage.md).
- Ask clarification questions before making assumptions
- Refer to @docs/explanation/vision-and-mission.md and @docs/reference/tech-stack-reference.md for guidance
- Never commit! Ask for review with suggested commit message (description + body)
