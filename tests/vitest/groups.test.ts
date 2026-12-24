// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import Ajv from "ajv";
import schema from "../../src/SOCStash.Browser.Firefox/wwwroot/settings-v1.schema.json";
import {
  groupFor,
  groupLabel,
  saveGroup,
  suggestions,
  validateSettings,
  project,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";

const groups = [
  { id: "a", pattern: "example.org", alias: "First" },
  { id: "b", pattern: "https://x.example.org/a?*", alias: "First" },
  { id: "c", pattern: "https://x.example.org/a?case=*" },
];
const settings = {
  version: 1 as const,
  mode: "horizontal-tabs",
  selected: "",
  groups,
};
const stashes = [
  { id: "1", creationUrl: "https://x.example.org/a?case=2#local" },
  { id: "2" },
];
it("uses the most literal path after host precedence regardless of entry order", () => {
  for (const entries of [groups, groups.toReversed()]) {
    expect(groupFor(entries, stashes[0].creationUrl)?.id).toBe("c");
    expect(groupFor(entries, "https://x.example.org/a?other")?.id).toBe("b");
    expect(groupFor(entries, "http://example.org/a")?.id).toBe("a");
    expect(groupFor(entries, null)).toBeUndefined();
    expect(groupFor(entries, "https://fakeexample.org/a")).toBeUndefined();
  }
});
it("rejects expanded duplicates by name and disambiguates aliases", () => {
  const copy = structuredClone(groups);
  expect(groupLabel(copy, copy[0])).toContain("example.org");
  expect(() => saveGroup(copy, "", "HTTP://*.EXAMPLE.org/*", "")).toThrow(
    "First",
  );
  expect(copy).toEqual(groups);
  saveGroup(copy, "b", "test.org", "  Changed ");
  expect(copy[1]).toEqual({ id: "b", pattern: "test.org", alias: "Changed" });
  expect(groupLabel(copy, copy[0])).toBe("First");
  expect(() => saveGroup(copy, "b", "test.org", "abc\nx")).toThrow();
  expect(() => saveGroup(copy, "b", "test.org", "a".repeat(65))).toThrow();
});
it("previews hosts without writing and places unmatched stashes together", () => {
  expect(suggestions([], stashes)).toEqual([
    { pattern: "x.example.org", count: 1 },
  ]);
  const view = project(settings, { activeId: "1", stashes });
  expect(view.selected).toBe("c");
  expect(view.groups.at(-1)?.members).toEqual(["2"]);
  expect(groups).toHaveLength(3);
});
it("validates settings before replacing anything", () => {
  expect(validateSettings(settings)).toEqual(settings);
  expect(new Ajv().compile(schema)(settings)).toBe(true);
  for (const invalid of [
    { mode: "tabs" },
    { version: 2 },
    { entries: [] },
    { groups: [...groups, { id: "d", pattern: "example.org" }] },
  ]) {
    expect(() => validateSettings({ ...settings, ...invalid })).toThrow();
  }
});

it("assigns stashes across hosts only on the configured wildcard port", () => {
  const saved = structuredClone(settings);
  saved.groups = [];
  saveGroup(saved.groups, "", "HTTPS://*:8443/*", "");
  const [group] = validateSettings(saved).groups;
  expect(group.pattern).toBe("https://*:8443/*");
  expect(groupFor([group], "https://alpha.test:8443/")).toEqual(group);
  expect(groupFor([group], "https://beta.test:8443/")).toEqual(group);
  expect(groupFor([group], "https://alpha.test/")).toBeUndefined();
  expect(() => saveGroup(saved.groups, "", "https://*:65536/*", "")).toThrow();
});

it("enforces the documented idle and resume minute limits on import", () => {
  const valid = new Ajv().compile(schema);
  for (const minutes of [0, 1, 1.5, 720, 721, 1440, 1441, "1"]) {
    for (const candidate of [
      { ...settings, idleMinutes: minutes },
      { ...settings, resume: { enabled: true, minutes, hosts: [] } },
    ]) {
      if (valid(candidate))
        expect(validateSettings(candidate)).toEqual(candidate);
      else expect(() => validateSettings(candidate)).toThrow();
    }
  }
});
