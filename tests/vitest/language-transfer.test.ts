// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import {
  changeGroup,
  settingsKey,
  validateSettings,
  type Settings,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";
import {
  languageView,
  setRegistry,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/language-settings";
import {
  decidePool,
  importSettings,
  planSettings,
  reviewSettings,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/language-transfer";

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

it("retries a failed clear after reopening even if eligibility returns", async () => {
  const saved = structuredClone(local);
  const { sendMessage } = stub(saved);
  const data = new Map<string, unknown>([[settingsKey, saved]]);
  browser.storage.local.get = async (key) => ({ [key]: data.get(key) });
  browser.storage.local.set = async (values) => {
    for (const [key, value] of Object.entries(values)) data.set(key, value);
  };
  const state = {
    activeId: "active",
    stashes: [
      {
        id: "inactive",
        languageOverrideId: "esql",
        number: 2,
        fallbackNumber: 5,
      },
      { id: "active", name: "Alert", languageOverrideId: "old" },
    ],
  };
  sendMessage.mockRejectedValue(new Error("write failed"));
  const first = await languageView(saved, structuredClone(state));
  expect(first.notices).toEqual([
    { key: "poolOverrideFailed", args: ["5", "esql"] },
    { key: "poolOverrideFailed", args: ["Alert", "old"] },
  ]);
  vi.resetModules();
  const reopened =
    await import("../../src/SOCStash.Browser.Firefox/scripts/stashes/language-settings");
  reopened.setRegistry(ids);
  saved.pools![0].members.push("esql");
  state.stashes[1].languageOverrideId = "kql";
  sendMessage.mockReset().mockResolvedValue({ status: "Saved" });
  const result = await reopened.languageView(saved, state);
  expect(state.stashes.map((stash) => stash.languageOverrideId)).toEqual([
    null,
    "kql",
  ]);
  expect(result.notices.map((notice) => notice.key)).toEqual([
    "poolOverrideRemoved",
  ]);
  expect(result.notices[0].args).toEqual(["5", "esql"]);
  expect(sendMessage).toHaveBeenCalledOnce();
  state.stashes[0].languageOverrideId = "esql";
  await reopened.languageView(saved, state);
  expect(state.stashes[0].languageOverrideId).toBe("esql");
});

it("retains a failed clear in the open sidebar when both writes fail", async () => {
  const saved = structuredClone(local);
  const { sendMessage, set } = stub(saved);
  const state = {
    activeId: "active",
    stashes: [{ id: "active", number: 7, languageOverrideId: "esql" }],
  };
  sendMessage.mockResolvedValueOnce({ status: "Failed" });
  set.mockRejectedValueOnce(new Error("quota"));
  const first = await languageView(saved, structuredClone(state));
  expect(first.notices).toEqual([
    { key: "poolOverrideFailed", args: ["7", "esql"] },
  ]);
  saved.pools![0].members.push("esql");
  await languageView(saved, state);
  expect(state.stashes[0].languageOverrideId).toBeNull();
  expect(sendMessage).toHaveBeenCalledTimes(2);
});

it.each([true, false])(
  "recovers the latest retry snapshot after reopening (pending %s)",
  async (pending) => {
    const saved = structuredClone(local);
    const { sendMessage, set } = stub(saved);
    const key = "socstashPendingLanguageClears";
    const disk = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (id: string) => disk.get(id) ?? null,
      setItem: (id: string, data: string) => disk.set(id, data),
      removeItem: (id: string) => disk.delete(id),
    });
    const state = {
      activeId: "active",
      stashes: [{ id: "active", languageOverrideId: "esql", name: "Private" }],
    };
    if (pending) sendMessage.mockRejectedValueOnce(new Error("write failed"));
    else
      browser.storage.local.get = async () => ({ [key]: [["active", "esql"]] });
    set.mockRejectedValueOnce(new Error("quota"));
    await languageView(saved, structuredClone(state));
    expect(disk.get(key)).toBe(
      JSON.stringify(pending ? [["active", "esql"]] : []),
    );
    vi.resetModules();
    const reopened =
      await import("../../src/SOCStash.Browser.Firefox/scripts/stashes/language-settings");
    reopened.setRegistry(ids);
    saved.pools![0].members.push("esql");
    await reopened.languageView(saved, state);
    expect(state.stashes[0].languageOverrideId).toBe(pending ? null : "esql");
    expect(set).toHaveBeenLastCalledWith({ [key]: [] });
    expect(disk.size).toBe(0);
  },
);
