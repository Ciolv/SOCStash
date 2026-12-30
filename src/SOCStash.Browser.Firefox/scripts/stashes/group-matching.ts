// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expand, matchesDocument } from "../activation/plan.js";
import type { Group, Settings } from "./groups.js";
import { orderPatterns } from "./resolution.js";

export const settingsKey = "socstashSettings";
export const defaultMode = "horizontal-tabs";

export async function readSettings(): Promise<Settings> {
  const data = await browser.storage?.local?.get(settingsKey);
  return (
    (data?.[settingsKey] as Settings | undefined) ?? {
      version: 1,
      groups: [],
      mode: defaultMode,
      selected: "",
    }
  );
}

export function orderedEntries(groups: Group[], order = orderPatterns) {
  const entries = groups.flatMap((group) =>
    expand(group.pattern).map((pattern) => ({ pattern, group })),
  );
  if (groups.length < 2) return entries;
  return Array.from(order(entries.map((entry) => entry.pattern)), (index) => {
    const entry = entries[index];
    if (!entry) throw new RangeError("Invalid group order index");
    return entry;
  });
}

export function matcher(groups: Group[], order = orderPatterns) {
  const entries = orderedEntries(groups, order);
  return (url?: string | null) =>
    url
      ? entries.find((entry) => matchesDocument(entry.pattern, url))?.group
      : undefined;
}
