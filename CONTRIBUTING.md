<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Maintainer Time & Scope

This is a leisure project. I value my time and the time of others.

**What this means:**

- I expect all interactions in this project to stay on topic and follow the [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md)
- I won't engage in debates about politics, philosophy, or topics other than this code base
- If I remove content, no explanation is guaranteed
- I do not have the capacity to moderate a community forum in this repository

**If you want broader discussion:**

- Find or create a separate space for those conversations somewhere else
- This repo is for code, bugs, and feature requests only

I appreciate your understanding.

## Code Style & Conventions

- **Language**: C# and TypeScript
- **Doc Comments**: Required on all public classes and methods
- **Comments**: Only if strictly required to explain _why_ something happens, not _what_ the code does
- **SOLID principles**: Should be followed
- **KISS principles**: Keep classes, methods, interfaces etc. small and simple with clear, concise names,
  so that no comments are necessary
- **Security-sensitive code**: Never include secure material (e.g. API keys) unredacted in logs.
  Never include such material in dumps
- **Error messages**: User-facing messages must be non-technical and actionable (no stack traces, no jargon)

## Commit Format

This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification.
This standardises commit messages to enable automated changelog generation, semantic versioning,
and clearer commit history.

### Structure

```txt
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

#### Types

| Type       | Purpose                                               |
| ---------- | ----------------------------------------------------- |
| `feat`     | New feature (triggers minor version bump)             |
| `fix`      | Bug fix (triggers patch version bump)                 |
| `docs`     | Documentation changes only                            |
| `style`    | Formatting, missing semicolons, no code change        |
| `refactor` | Code restructuring without behavior change            |
| `perf`     | Performance improvements                              |
| `test`     | Adding or updating tests                              |
| `chore`    | Maintenance tasks, dependencies, build config         |
| `security` | Security-related fixes or improvements                |
| `ci`       | Changes to continuous integration configuration files |
| `build`    | Build system or dependency changes                    |

#### Scope (Optional)

Specify the affected module or component:

```txt
feat(capture): store field/value pairs via ALT+click on highlighted candidates
feat(stash): support parallel investigations with multiple stashes
```

#### Breaking Changes

Append `!` after type or use `BREAKING CHANGE:` in footer:

```txt
feat(stash)!: rework stash persistence schema in IndexedDB
```

```txt
feat(templates)!: align template placeholder syntax with KQL field names

BREAKING CHANGE: Previously saved query templates referencing
{{value_n}} placeholders no longer resolve and must be recreated
or re-imported.
```

### License annotation

SOCStash follows the [REUSE specification](https://reuse.software/).
Therefore, every file must carry SPDX copyright and license headers, and the full license texts
must be contained in the [LICENSES](LICENSES/) directory.

A script is provided that automatically annotates the correct license headers for you.
From the projects root directory, the script can be executed with the following command, and your handle in place:

```shell
dotnet run ./scripts/licensing.cs -- YOUR_HANDLE .
```

In a Git checkout, the script uses Git to skip ignored files (including build output).
Tracked files are still eligible for annotation, and `LICENSES/` is always skipped.

#### Pre-commit Hook Setup

This project uses pre-commit to enforce formatting and consistency checks before each commit.
After cloning the repository, run `dotnet tool restore` and install the hooks with `pre-commit install`.
The hooks then run automatically on every commit.
CI expects a passing pre-commit run, so commits failing the checks will not be accepted.

With Node.js 24 LTS, run `npm ci --ignore-scripts` and `npm run check:setup` from the repository root before your first
commit and after changing lockfiles. See [repository quality checks](docs/reference/quality-checks.md)
for prerequisites and commands to reproduce CI failures.

Pre-commit checks lint and formatting for TypeScript changes. Run `npm run format` to fix formatting or
run `npm run format:check` and `npm run lint` to check without committing.
See [TypeScript checks](docs/reference/typescript-checks.md) for compiler settings and lint rules.

The CycloneDX check runs only on request. Run `pre-commit run cyclonedx-dotnet --hook-stage manual --all-files`.
The hook uses `jq` to compare a temporary CycloneDX SBOM with the tracked
`artifacts/sbom/socstash-dotnet.cdx.json`. It ignores the serial number and timestamp and never
rewrites the tracked file. If the check reports a missing or stale SBOM, run
`sh scripts/generate-dotnet-sbom.sh --update` from the repository root and stage the result.
Run `dotnet tool restore` again after changes to `dotnet-tools.json`.

See [Run architecture and mutation tests](docs/how-to-guides/run-architecture-and-mutation-tests.md)
for architecture checks in the normal test suite and optional, on-demand mutation testing.

Run TypeScript unit tests with `npm run test:unit` after `npm ci --ignore-scripts`. Add `*.test.ts` files under
`tests/vitest/`. These tests run in Node.js and do not require Firefox.
