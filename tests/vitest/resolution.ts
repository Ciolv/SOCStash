// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { vi } from "vitest";

// Core owns the decisions. Supply fixed responses to the Firefox adapter under test.
export function stubResolution(
  choices: Record<string, string[]> = { "": [] },
  order?: number[] | ((patterns: string[]) => number[]),
) {
  const invokeMethod = vi.fn(
    (assembly: string, method: string, values: unknown[]) => {
      if (assembly === "SOCStash.Browser.Firefox") {
        if (method === "OrderPatterns")
          return typeof order === "function"
            ? order(values as string[])
            : (order ?? values.map((_, index) => index));
        if (method === "LanguageChoices")
          return Object.entries(choices).map(([poolId, choices]) => ({
            poolId,
            choices,
          }));
      }
      throw new Error(`Unexpected call to ${assembly}.${method}`);
    },
  );
  vi.stubGlobal("DotNet", { invokeMethod });
  return invokeMethod;
}
