<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## ADR 0001: Use hexagonal architecture and vertical slices

**Status:** Accepted.

### Context

The MVP runs in Firefox, but the application rules should be usable from Chromium and from a
future desktop app. The browser contexts for content, background work, and rendering have
different capabilities and lifetimes. Those differences should not leak into stash policy.

### Decision

Use ports and adapters at host and infrastructure boundaries. The shared C# application defines
the use cases and the contracts for services such as persistence, time, and query formatting.
Firefox, and later other hosts, implement the applicable contracts. Keep application logic in
C# as far as possible. Where needed, write browser and DOM API bridges in TypeScript and compile
them to JavaScript for the browser. Blazor handles sidebar rendering.

Organize the application into vertical slices by feature. Keep shared rules with the feature
that owns them: for example, Capture hands a candidate pair to Stashes, and every successful
resume uses the same activation operation as a manual stash switch. The
[architecture overview](../docs/explanation/architecture.md#feature-slices) lists the slice boundaries.

### Alternatives and consequences

- **Traditional layers:** simple initially, but storage and UI boundaries do not necessarily
  map to the browser and desktop hosts. Explicit ports make those seams visible.
- **Clean or Onion Architecture:** can enforce the same inward dependency rule. Ports and
  adapters better describe this project's host boundaries without prescribing extra projects,
  mappers, or interfaces for each use case.
- **A plugin kernel:** useful if adapters later need independent deployment. Built-in adapters
  are enough for the MVP and avoid a plugin compatibility and trust model.

Core tests can run without a browser. Boundary contracts still need design and tests, notably
where an operation requires a transaction. Use separate ports only where a real dependency
crosses the boundary; do not introduce a general-purpose plugin contract.
