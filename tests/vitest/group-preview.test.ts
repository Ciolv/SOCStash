// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubResolution } from "./resolution";
import {
  project,
  saveGroup,
  suggestions,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";

const groups = [{ id: "fixed", pattern: "https://x.example.org/case/*" }];
const stashes = [
  "example.org/",
  "x.example.org/",
  "x.example.org/case/1",
  "y.x.example.org/",
].map((path, index) => ({ id: String(index), creationUrl: "https://" + path }));
const hosts = ["example.org", "x.example.org", "y.x.example.org"];

const priority = [
  "https://*.y.x.example.org/*",
  "http://*.y.x.example.org/*",
  "https://*.x.example.org/*",
  "http://*.x.example.org/*",
  groups[0].pattern,
  "https://*.example.org/*",
  "http://*.example.org/*",
];
beforeEach(() => {
  stubResolution(undefined, (patterns) =>
    priority
      .map((pattern) => patterns.indexOf(pattern))
      .filter((index) => index >= 0),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it("updates each proposed host against the selection and existing path rules", () => {
  for (const chosen of [
    hosts,
    hosts.toReversed(),
    hosts.slice(0, 2),
    hosts.slice(1),
    [],
  ]) {
    const preview = suggestions(groups, stashes, chosen);
    expect(preview.map((item) => item.pattern)).toEqual(hosts);
    for (const { pattern, count } of preview) {
      const saved = [...groups];
      for (const host of new Set([...chosen, pattern]))
        saveGroup(saved, "", host, "");
      const view = project(
        { version: 1, groups: saved, mode: "all", selected: "" },
        { activeId: "0", stashes },
      );
      expect(count).toBe(
        view.groups.find((g) => g.pattern === pattern)?.members.length,
      );
    }
    expect(groups).toHaveLength(1);
  }
});

it("omits conflicts and ignores stale choices without creating anything", () => {
  const existing = [{ id: "root", pattern: "example.org" }];
  expect(
    suggestions(existing, stashes, ["example.org", "missing.org"]),
  ).toEqual([
    { pattern: "x.example.org", count: 3 },
    { pattern: "y.x.example.org", count: 1 },
  ]);
  expect(existing).toHaveLength(1);
});
