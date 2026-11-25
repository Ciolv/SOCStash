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

#### Pre-commit Hook Setup

This project uses pre-commit to enforce formatting and consistency checks before each commit.
After cloning the repository, install the hooks once with `pre-commit install`.
The hooks then run automatically on every commit.
CI expects a passing pre-commit run, so commits failing the checks will not be accepted.
