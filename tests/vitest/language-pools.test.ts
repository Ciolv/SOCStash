// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it } from "vitest";
import {
  cleanPools,
  editPools,
  mergePools,
  parsePools,
  type Pool,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/language-pools.js";

const ids = ["kql", "lucene", "esql"];
function pool(id: string, name: string, members = ["kql"]): Pool {
  return { id, name, members, defaultId: members[0] ?? null };
}
const a = pool("A", "One");
const b = pool("B", "Two");

it("rejects repeated IDs or names and invalid definitions before merging", () => {
  expect(() => parsePools([a, { ...b, id: "A" }])).toThrow("A");
  expect(() => parsePools([a, { ...b, name: " one " }])).toThrow(/one/i);
  for (const invalid of [
    null,
    {},
    { ...a, members: ["x", "x"] },
    { ...a, defaultId: "bad" },
    { ...a, id: "" },
    { ...a, name: "x".repeat(65) },
    { ...a, extra: true },
  ]) {
    expect(() => parsePools([invalid])).toThrow();
  }
  expect(parsePools([pool("p", "  Test ", [])])[0].name).toBe("Test");
});

it("cleans unavailable languages and either replaces or clears their defaults", () => {
  const pools = [
    pool("a", "A", ["old", "kql"]),
    pool("b", "B", ["old", "kql", "lucene"]),
    pool("c", "C", ["old"]),
  ];
  const result = cleanPools(pools, ids);
  expect(result.pools.map((p) => p.defaultId)).toEqual(["kql", null, null]);
  expect(result.notices.map((n) => n.key)).toEqual([
    "poolReplaced",
    "poolCleared",
    "poolCleared",
  ]);
  expect(result.pools[2].members).toEqual([]);
  expect(pools[0].members).toContain("old");
});

it("resolves ID matches first and uses a freed name for a new pool", () => {
  const incoming = [pool("N", "One"), pool("A", "Renamed"), b];
  const result = mergePools([a, b], incoming, new Map());
  expect(result.pools).toEqual([incoming[1], b, incoming[0]]);
  expect(result.mapping.get("N")).toBe("N");
  expect(result.rows.map((row) => row.action)).toEqual([
    "update",
    "reuse",
    "add",
  ]);
});

it("requires decisions for name matches and keeps local identity on override", () => {
  const incoming = pool("X", "one", ["lucene"]);
  const pending = mergePools([a], [incoming], new Map());
  expect(pending.complete).toBe(false);
  expect(pending.pools).toEqual([a]);
  const skip = mergePools([a], [incoming], new Map([["X", "skip"]]));
  expect(skip.mapping.has("X")).toBe(false);
  expect(skip.complete).toBe(true);
  const override = mergePools([a], [incoming], new Map([["X", "override"]]));
  expect(override.mapping.get("X")).toBe("A");
  expect(override.pools).toEqual([{ ...incoming, id: "A" }]);
});

it("never overrides two different pools in one decision", () => {
  const incoming = pool("A", "Two");
  const pending = mergePools([a, b], [incoming], new Map([["A", "override"]]));
  expect(pending.complete).toBe(false);
  expect(pending.rows[0].action).toBe("collision");
  const skipped = mergePools([a, b], [incoming], new Map([["A", "skip"]]));
  expect(skipped.complete).toBe(true);
  expect(skipped.pools).toEqual([a, b]);
  expect(skipped.mapping.size).toBe(0);
});

it("preserves assignments on membership edits and clears them on confirmed deletion", () => {
  const settings = {
    pools: [a, b],
    groups: [{ poolId: "A" }, { poolId: "B" }, { poolId: "A" }],
  };
  const empty = pool("A", "Changed", []);
  editPools(settings, a, empty, ids);
  expect(settings.groups[0].poolId).toBe("A");
  expect(() => editPools(settings, a, null, ids)).toThrow();
  expect(() => editPools(settings, null, pool("C", "two"), ids)).toThrow();
  expect(() =>
    editPools(settings, null, pool("C", "Three", ["unknown"]), ids),
  ).toThrow();
  editPools(settings, empty, null, ids);
  expect(settings.pools).toEqual([b]);
  expect(settings.groups).toEqual([{}, { poolId: "B" }, {}]);
});
