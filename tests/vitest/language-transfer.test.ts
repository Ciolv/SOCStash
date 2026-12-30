// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { stubResolution } from "./resolution";
import Ajv from "ajv";
import settingsSchema from "../../src/SOCStash.Browser.Firefox/wwwroot/settings-v1.schema.json";
import groupSchema from "../../src/SOCStash.Browser.Firefox/wwwroot/groups-v1.schema.json";
import {
  changeGroup,
  groupDocument,
  settingsKey,
  validateSettings,
  type Settings,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";
import {
  changeLanguage,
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
  stubResolution({ "": ["kql"], saved: ["kql"] });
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

it.each(["constructor", "__proto__"])(
  "reads the locked pool %s on each override edit",
  async (poolId) => {
    const saved = structuredClone(local);
    saved.groups[0].poolId = poolId;
    saved.pools![0].id = poolId;
    const { sendMessage } = stub(saved);
    stubResolution({ "": ["kql", "esql"], [poolId]: ["kql"] });
    const url = "https://example.org/";
    expect(await changeLanguage("a", url, null, "esql")).toBe(false);
    expect(sendMessage).not.toHaveBeenCalled();
    saved.groups[0].poolId = "removed";
    expect(await changeLanguage("a", url, null, "esql")).toBe(true);
    expect(sendMessage).toHaveBeenCalledWith({
      type: "stash-language",
      id: "a",
      language: {
        id: "esql",
        expectedUrl: url,
        expectedOverride: null,
        eligible: ["kql", "esql"],
      },
    });
  },
);

it("resolves all overrides once per snapshot, distinguishing empty and unassigned pools", async () => {
  const saved = structuredClone(local);
  const { sendMessage } = stub(saved);
  const resolve = stubResolution({ "": ["kql"], saved: [] });
  const state = {
    activeId: "a",
    stashes: [
      {
        id: "a",
        creationUrl: "https://example.org/",
        languageOverrideId: "kql",
      },
      { id: "b", languageOverrideId: "kql" },
    ],
  };
  await languageView(saved, state);
  expect(resolve).toHaveBeenCalledExactlyOnceWith(
    "SOCStash.Browser.Firefox",
    "LanguageChoices",
    saved.pools,
  );
  expect(state.stashes.map((s) => s.languageOverrideId)).toEqual([null, "kql"]);
  expect(sendMessage).toHaveBeenCalledOnce();
});

it("does not mutate overrides or send clears if resolution fails", async () => {
  const saved = structuredClone(local);
  const { sendMessage } = stub(saved);
  const state = {
    activeId: "active",
    stashes: [{ id: "active", languageOverrideId: "gone" }],
  };
  vi.stubGlobal("DotNet", {
    invokeMethod: () => {
      throw new Error("offline");
    },
  });
  await expect(languageView(saved, state)).rejects.toThrow("offline");
  expect(state.stashes[0].languageOverrideId).toBe("gone");
  expect(sendMessage).not.toHaveBeenCalled();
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
  stubResolution({ "": ids, saved: ids });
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
  stubResolution({ "": ids, saved: ids });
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
    stubResolution({ "": ids, saved: ids });
    await reopened.languageView(saved, state);
    expect(state.stashes[0].languageOverrideId).toBe(pending ? null : "esql");
    expect(set).toHaveBeenLastCalledWith({ [key]: [] });
    expect(disk.size).toBe(0);
  },
);

it("exports only group definitions and their referenced pools once", () => {
  const groups = [
    { id: "g1", pattern: "lab.test", alias: "Lab", poolId: "saved" },
    { id: "g2", pattern: "live.test", poolId: "saved" },
    { id: "g3", pattern: "other.test" },
  ];
  const file = groupDocument({
    ...local,
    groups,
    follow: "private",
    pools: [
      ...local.pools!,
      { id: "unused", name: "Unused", members: [], defaultId: null },
    ],
  });
  expect(file).toEqual({ version: 1, groups, pools: local.pools });
  const ajv = new Ajv().addSchema(settingsSchema, "settings-v1.schema.json");
  expect(ajv.compile(groupSchema)(file)).toBe(true);
});

it.each([true, false])(
  "imports only group data (legacy settings file: %s)",
  async (legacy) => {
    const saved = { ...local, follow: "keep me", selected: "g" };
    const { set } = stub(saved);
    const group = {
      id: "news",
      pattern: "news.example.org",
      alias: "News",
      poolId: "remote",
    };
    const pools = [
      { id: "remote", name: "News", members: ["old"], defaultId: "old" },
    ];
    const input = {
      version: 1,
      groups: [group],
      pools,
      ...(legacy
        ? {
            mode: "vertical-tabs",
            selected: "news",
            idleMinutes: 5,
            resume: { enabled: false, minutes: 5, hosts: ["private.test"] },
            pools: [
              ...pools,
              {
                id: "unrelated",
                name: "Private",
                members: [],
                defaultId: null,
              },
            ],
          }
        : {}),
    };
    const result = await reviewSettings({
      files: [{ text: async () => JSON.stringify(input) }],
    } as unknown as HTMLInputElement);
    expect(result).toMatchObject({
      complete: true,
      notices: [{ key: "poolCleared", args: ["News", "old", ""] }],
    });
    expect(set).not.toHaveBeenCalled();
    await importSettings();
    expect(set).toHaveBeenCalledWith({
      [settingsKey]: {
        ...saved,
        groups: [...local.groups, group],
        pools: [
          ...local.pools!,
          { id: "remote", name: "News", members: [], defaultId: null },
        ],
      },
    });
  },
);

it.each([
  { version: 1, groups: [] },
  { version: 1, pools: [] },
  { version: 1, groups: [], pools: [], idleMinutes: 5 },
])("rejects malformed or mixed group files: %j", async (input) => {
  const { set } = stub(local);
  const review = await reviewSettings({
    files: [{ text: async () => JSON.stringify(input) }],
  } as unknown as HTMLInputElement);
  expect(review).toMatchObject({ error: "groupInvalid" });
  expect(set).not.toHaveBeenCalled();
});

it("saves and clears a group default without changing its language pool", async () => {
  const { set } = stub(local);
  const edit = {
    action: "save",
    id: "g",
    pattern: "example.org",
    alias: "Lab",
    poolId: "saved",
    patterns: [],
    marker: "",
  };
  await changeGroup({ ...edit, defaultTemplate: "Report" });
  const expected = { ...local.groups[0], alias: "Lab" };
  expect(set).toHaveBeenCalledWith({
    [settingsKey]: {
      ...local,
      groups: [{ ...expected, defaultTemplate: "Report" }],
    },
  });
  const clearing = stub({
    ...local,
    groups: [{ ...expected, defaultTemplate: "Report" }],
  });
  await changeGroup({ ...edit, alias: "Inline", defaultTemplate: null });
  expect(clearing.set).toHaveBeenCalledWith({
    [settingsKey]: {
      ...local,
      groups: [{ ...expected, alias: "Inline", defaultTemplate: "Report" }],
    },
  });
  await changeGroup({ ...edit, defaultTemplate: "" });
  expect(clearing.set).toHaveBeenCalledWith({
    [settingsKey]: { ...local, groups: [expected] },
  });
});

it("transfers default names for new groups and keeps local assignments on collision", () => {
  const groups = incoming.groups.map((group) => ({
    ...group,
    defaultTemplate: "Report",
  }));
  const file = groupDocument({ ...incoming, groups });
  const validate = new Ajv()
    .addSchema(settingsSchema, "settings-v1.schema.json")
    .compile(groupSchema);
  expect(validate(file)).toBe(true);
  expect(file.groups).toEqual(groups);
  const plan = planSettings(local, { ...incoming, ...file }, new Map(), ids);
  expect(plan.result.groups.map((g) => g.defaultTemplate)).toEqual([
    undefined,
    "Report",
    "Report",
  ]);
  expect(plan.review.patterns[0].defaultTemplate).toBe("Report");
  expect(plan.review.patterns[1].defaultTemplate).toBeUndefined();
});

it("rejects malformed default names at the affected group", () => {
  const validate = new Ajv().compile(settingsSchema);
  for (const defaultTemplate of [null, 1, "", " ", "a\nb", "a".repeat(65)]) {
    const groups = [{ ...local.groups[0], defaultTemplate }];
    expect(validate({ ...local, groups })).toBe(false);
    expect(() => validateSettings({ ...local, groups })).toThrow(
      "/groups/0/defaultTemplate",
    );
  }
});
