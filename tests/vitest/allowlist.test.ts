// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import Ajv from "ajv";
import schema from "../../src/SOCStash.Browser.Firefox/wwwroot/allowlist-v1.schema.json";
import {
  parseFile,
  exportFile,
  mergePatterns,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/allowlist";

it("exports only patterns and round trips through the packaged schema", () => {
  const validate = new Ajv().compile(schema);
  for (const entries of [
    [],
    [{ pattern: "https://a.example/A?X=1", denied: true }],
  ]) {
    const file = exportFile(entries);
    expect(validate(JSON.parse(file))).toBe(true);
    expect(parseFile(file)).toEqual({
      schemaVersion: 1,
      entries: entries.map((e) => e.pattern),
    });
  }
});
it("distinguishes future versions, structural errors and malformed JSON", () => {
  expect(parseFile('{"schemaVersion":2}')).toEqual({ error: "sitesNewer" });
  expect(parseFile('{"schemaVersion":1,"entries":["ok",null]}')).toEqual({
    error: "sitesInvalid",
    location: "/entries/1",
  });
  for (const raw of [
    "{",
    "null",
    "{}",
    '{"entries":[],"schemaVersion":1,"extra":false}',
  ]) {
    expect(parseFile(raw)).toMatchObject({ error: "sitesInvalid" });
  }
});
it("merges canonical patterns, expands shorthand and preserves distinct constraints", () => {
  const existing = [{ pattern: "https://*.example.org/*", denied: true }];
  const input = [
    "example.org",
    "HTTPS://*.EXAMPLE.ORG/*",
    "https://a.example.org/A?q",
    "https://a.example.org/A?Q",
    "file:///tmp",
    "bad host",
    "bad/host",
    "a@b",
    "*.bad",
  ];
  const merged = mergePatterns(existing, input);
  expect(merged.counts).toEqual({ imported: 3, duplicates: 2, skipped: 5 });
  expect(merged.entries[0]).toEqual(existing[0]);
  expect(mergePatterns(merged.entries, input).counts).toEqual({
    imported: 0,
    duplicates: 5,
    skipped: 5,
  });
});
