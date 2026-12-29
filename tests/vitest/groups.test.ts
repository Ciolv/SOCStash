// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { stubResolution } from "./resolution";
import Ajv from "ajv";
import schema from "../../src/SOCStash.Browser.Firefox/wwwroot/settings-v1.schema.json";
import {
  matcher,
  groupLabel,
  saveGroup,
  suggestions,
  validateSettings,
  project,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";

afterEach(() => {
  vi.unstubAllGlobals();
});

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
it("rejects an out-of-bounds group index returned by Core", () => {
  expect(() => matcher(groups, () => [0, 1, 2, 4])).toThrow(RangeError);
});

it("applies the Core order to canonical entries once across all stash URLs", () => {
  const order = stubResolution(undefined, [2, 3, 0, 1]);
  const view = project(settings, {
    activeId: "1",
    stashes: [
      ...stashes,
      { id: "3", creationUrl: "http://example.org/a" },
      { id: "4", creationUrl: "not a URL" },
    ],
  });
  expect(order).toHaveBeenCalledExactlyOnceWith(
    "SOCStash.Browser.Firefox",
    "OrderPatterns",
    [
      "https://*.example.org/*",
      "http://*.example.org/*",
      groups[1].pattern,
      groups[2].pattern,
    ],
  );
  expect(view.groups.map((group) => group.members)).toEqual([
    ["3"],
    ["1"],
    [],
    ["2", "4"],
  ]);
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
  stubResolution(undefined, [3, 2, 0, 1]);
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
  const match = matcher([group]);
  expect(match("https://alpha.test:8443/")).toEqual(group);
  expect(match("https://beta.test:8443/")).toEqual(group);
  expect(match("https://alpha.test/")).toBeUndefined();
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
