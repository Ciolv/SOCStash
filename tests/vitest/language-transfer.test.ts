// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import {
  changeGroup,
  settingsKey,
  validateSettings,
  type Settings,
} from "../../src/SOCStash.Firefox/scripts/stashes/groups";
import {
  languageView,
  setRegistry,
} from "../../src/SOCStash.Firefox/scripts/stashes/language-settings";
import {
  decidePool,
  importSettings,
  planSettings,
  reviewSettings,
} from "../../src/SOCStash.Firefox/scripts/stashes/language-transfer";

const local: Settings = {
  version: 1,
  mode: "all",
  selected: "",
  groups: [{ id: "g", pattern: "example.org", poolId: "saved" }],
  pools: [{ id: "saved", name: "Test", members: ["kql"], defaultId: "kql" }],
};
const incoming: Settings = {
  ...local,
  groups: [
    { id: "new", pattern: "new.example.org", poolId: "remote" },
    { id: "same", pattern: "example.org", poolId: "remote" },
    { id: "other", pattern: "other.example.org", poolId: "invalid" },
  ],
  pools: [
    { id: "remote", name: "Test", members: ["esql", "old"], defaultId: "old" },
  ],
};
const ids = ["kql", "esql"];

afterEach(() => vi.unstubAllGlobals());

function stub(saved: Settings) {
  setRegistry(ids);
  const get = vi.fn(async (key: string) =>
    key === settingsKey ? { [key]: structuredClone(saved) } : {},
  );
  const set = vi.fn(async () => undefined);
  const sendMessage = vi.fn(async () => ({ status: "Saved" }));
  vi.stubGlobal("browser", {
    storage: { local: { get, set } },
    runtime: { sendMessage },
  });
  vi.stubGlobal("navigator", {
    locks: { request: (_key: string, fn: () => unknown) => fn() },
  });
  return { set, sendMessage };
}

it("leaves existing settings intact for old files and maps accepted imports by ID", () => {
  const plan = planSettings(
    local,
    validateSettings(incoming),
    new Map([["remote", "override"]]),
    ids,
  );
  expect(plan.result.groups.map((g) => g.poolId)).toEqual([
    "saved",
    "saved",
    undefined,
  ]);
  expect(plan.review.patterns[1].unchanged).toBe(true);
  expect(plan.review.patterns[2].missing).toBe(true);
  expect(plan.result.pools[0].defaultId).toBe("esql");
  expect(plan.review.notices).toHaveLength(1);
  const older = planSettings(
    local,
    { ...local, groups: [], pools: undefined },
    new Map(),
    ids,
  );
  expect(older.result.groups).toEqual(local.groups);
  expect(older.result.pools).toEqual(local.pools);
});

it("requires a fresh review after concurrent changes and commits once", async () => {
  const saved = structuredClone(local);
  const { set } = stub(saved);
  const input = {
    files: [{ text: async () => JSON.stringify(incoming) }],
  } as unknown as HTMLInputElement;
  await reviewSettings(input);
  const review = decidePool("remote", "override");
  expect(review.complete).toBe(true);
  saved.mode = "horizontal-tabs";
  expect((await importSettings())?.complete).toBe(false);
  expect(set).not.toHaveBeenCalled();
  decidePool("remote", "skip");
  expect(await importSettings()).toBeNull();
  expect(set).toHaveBeenCalledTimes(1);
  expect(set).toHaveBeenCalledWith({
    [settingsKey]: expect.objectContaining({ pools: local.pools }),
  });
});

it("repairs deleted references, removes unknown members and clears inactive overrides", async () => {
  const saved = structuredClone(local);
  saved.groups[0].poolId = "missing";
  saved.pools![0].members.push("old");
  const { set, sendMessage } = stub(saved);
  const result = await languageView(saved, {
    activeId: "active",
    stashes: [
      { id: "active", languageOverrideId: "kql" },
      { id: "other", languageOverrideId: "esql", number: 3 },
    ],
  });
  expect(result.notices.map((n) => n.key)).toEqual([
    "poolRemoved",
    "poolMissing",
    "poolOverrideRemoved",
  ]);
  expect(set).toHaveBeenCalledOnce();
  expect(result.settings.groups[0].poolId).toBeUndefined();
  expect(sendMessage).toHaveBeenCalledWith(
    expect.objectContaining({ type: "stash-language", id: "other" }),
  );
});

it("fails closed when cleanup cannot be saved and refuses stale group drafts", async () => {
  const saved = structuredClone(local);
  saved.pools![0].members.push("old");
  const { set } = stub(saved);
  set.mockRejectedValueOnce(new Error("quota"));
  const view = await languageView(saved, { activeId: "a", stashes: [] });
  expect(view.failed).toBe(true);
  expect(view.settings.pools).toEqual([]);
  expect(view.notices).toEqual([]);
  const failure = await changeGroup({
    id: "g",
    poolId: "missing",
    action: "save",
    pattern: "example.org",
    alias: "",
    patterns: [],
    marker: "",
  });
  expect(failure?.key).toBe("poolInvalidChoice");
  expect(set).toHaveBeenCalledOnce();
});
