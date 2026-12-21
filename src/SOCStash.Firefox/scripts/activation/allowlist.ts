// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { parsePattern, type Entry } from "./plan.js";
import type { ValidateFunction } from "ajv";
import generated from "./validate-allowlist.js";
const validate = generated as ValidateFunction<Document>;

type Document = { schemaVersion: 1; entries: string[] };
export type FileError = {
  error: "sitesNewer" | "sitesInvalid";
  location?: string;
};
export type Counts = { imported: number; skipped: number; duplicates: number };
export type ImportResult =
  FileError | (Counts & { activationFailed?: boolean });

export function exportFile(entries: Entry[]) {
  return JSON.stringify(
    { schemaVersion: 1, entries: entries.map((entry) => entry.pattern) },
    null,
    2,
  );
}

export function parseFile(raw: string): Document | FileError {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: "sitesInvalid" };
  }
  if (
    data &&
    typeof data === "object" &&
    "schemaVersion" in data &&
    typeof data.schemaVersion === "number" &&
    Number.isInteger(data.schemaVersion) &&
    data.schemaVersion > 1
  )
    return { error: "sitesNewer" };
  if (validate(data)) return data as Document;
  const issue = validate.errors?.[0];
  return { error: "sitesInvalid", location: issue?.instancePath || "/" };
}

function expand(value: string) {
  const parsed = parsePattern(value);
  if (parsed) return [parsed.pattern];
  const host = value.trim();
  if (
    !/^[a-z0-9.-]+$/i.test(host) ||
    host
      .split(".")
      .some((part) => !part || part.startsWith("-") || part.endsWith("-"))
  )
    return [];
  const patterns = ["https", "http"].map((scheme) =>
    parsePattern(`${scheme}://*.${host}/*`),
  );
  return patterns.flatMap((item) => (item ? [item.pattern] : []));
}

export function mergePatterns(existing: Entry[], input: string[]) {
  const entries = [...existing];
  const known = new Set(entries.map((entry) => entry.pattern));
  const counts = { imported: 0, skipped: 0, duplicates: 0 };
  for (const value of input) {
    const patterns = expand(value);
    if (!patterns.length) counts.skipped++;
    for (const pattern of patterns) {
      if (known.has(pattern)) {
        counts.duplicates++;
        continue;
      }
      known.add(pattern);
      entries.push({ pattern });
      counts.imported++;
    }
  }
  return { entries, counts };
}
