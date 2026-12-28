// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { Pool } from "./language-pools.js";

// Sidebar projections run synchronously in the existing Blazor runtime.
declare const DotNet: {
  invokeMethod<T>(assembly: string, method: string, input: unknown): T;
};
const assembly = "SOCStash.Browser.Firefox";

export function orderPatterns(patterns: string[]): ArrayLike<number> {
  return DotNet.invokeMethod(assembly, "OrderPatterns", patterns);
}

export function languageChoices(pools: Pool[]): Map<string, string[]> {
  const rows = DotNet.invokeMethod<{ poolId: string; choices: string[] }[]>(
    assembly,
    "LanguageChoices",
    pools,
  );
  return new Map(rows.map(({ poolId, choices }) => [poolId, choices]));
}
