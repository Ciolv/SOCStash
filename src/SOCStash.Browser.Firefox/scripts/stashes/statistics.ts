// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { readSettings, settingsKey } from "./groups.js";
import {
  emptyInsights,
  peekStoredState,
  statisticsPointer,
  withStatisticsReplacement,
} from "./store.js";
import { activeLibrary, exportFile, readOrSave } from "../templates/library.js";
import { writer } from "../transfer-lock.js";

export const utcDay = () => new Date().toISOString().slice(0, 10);

async function snapshot() {
  const settings = await readSettings();
  const address = await activeLibrary();
  const { library } = await readOrSave(address);
  const insights =
    JSON.parse(await peekStoredState())?.insights ?? emptyInsights;
  const source = JSON.stringify([
    utcDay(),
    settings.groups,
    address,
    library,
    insights,
    await statisticsPointer(),
  ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(source),
  );
  return {
    stamp: Array.from(new Uint8Array(digest)).join("."),
    insights,
    items: library.items,
    groups: Object.fromEntries(settings.groups.map((g) => [g.id, g.id])),
  };
}

export function statisticsSnapshot() {
  return writer(snapshot);
}

export async function readStatistics(input: HTMLInputElement) {
  const file = input.files?.[0];
  input.value = "";
  if (!file) return null;
  const text = new TextDecoder("utf-8", { fatal: true }).decode(
    await file.arrayBuffer(),
  );
  return { ...(await statisticsSnapshot()), text };
}

export function replaceStatistics(stamp: string, counts: unknown[]) {
  return navigator.locks.request(settingsKey, () =>
    navigator.locks.request("preferences", async () => {
      const current = await snapshot();
      if (current.stamp !== stamp) return current;
      if (!Array.isArray(counts)) throw new TypeError();
      await withStatisticsReplacement(counts, (pointer) =>
        browser.storage.local.set(pointer),
      );
      return null;
    }),
  );
}

export function exportStatistics(text: string) {
  return exportFile(text, false, "socstash-statistics-v1.json");
}
