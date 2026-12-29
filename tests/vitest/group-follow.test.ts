// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { stubResolution } from "./resolution";
import { projectGroups } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/group-follow";
import {
  settingsKey,
  type Settings,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups";

const state = {
  activeId: "one",
  stashes: [
    { id: "one", creationUrl: "https://a.example/" },
    { id: "two", creationUrl: "https://b.example/" },
  ],
};

function setup(follow?: string) {
  stubResolution();
  const saved: Settings = {
    version: 1,
    mode: "horizontal-tabs",
    groups: [
      { id: "a", pattern: "a.example" },
      { id: "b", pattern: "b.example" },
    ],
    selected: "b",
    follow,
  };
  const set = vi.fn(async (data: Record<string, Settings>) => {
    Object.assign(saved, data[settingsKey]);
  });
  const get = async () => ({ [settingsKey]: structuredClone(saved) });
  vi.stubGlobal("browser", { storage: { local: { get, set } } });
  vi.stubGlobal("navigator", {
    locks: { request: (_key: string, run: () => Promise<void>) => run() },
  });
  return { saved, set };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("shares precedence between override checks and the sidebar projection", async () => {
  setup();
  const resolve = stubResolution({ "": ["kql"] });
  const stashes = state.stashes.map((stash) => ({
    ...stash,
    languageOverrideId: "kql",
  }));
  const view = await projectGroups({ ...state, stashes });
  expect(view.active).toBe("a");
  expect(resolve.mock.calls.map(([, method]) => method)).toEqual([
    "OrderPatterns",
    "LanguageChoices",
  ]);
});

it("preserves deliberate browsing until a closed-view activation cycle", async () => {
  const { saved, set } = setup("one/0/a");
  expect((await projectGroups(state)).selected).toBe("b");
  expect(set).not.toHaveBeenCalled();
  const back = { ...state, groupRevision: 2 };
  expect((await projectGroups(back)).selected).toBe("a");
  expect(saved.selected).toBe("a");
  await projectGroups(back);
  expect(set).toHaveBeenCalledOnce();
});

it("keeps the fallback after an empty group fills again", async () => {
  const { saved } = setup("one/0/a");
  await projectGroups({ ...state, stashes: [state.stashes[0]] });
  expect(saved.selected).toBe("a");
  expect((await projectGroups(state)).selected).toBe("a");
});

it("anchors imported choices to the first read and follows a capture", async () => {
  const { saved } = setup();
  expect((await projectGroups(state)).selected).toBe("b");
  expect(saved.follow).toBe("one/0/a");
  const captured = { ...state.stashes[0], captureCount: 1 };
  await projectGroups({ ...state, stashes: [captured, state.stashes[1]] });
  expect(saved.selected).toBe("a");
});

it("retries a failed fallback write without hiding the destination", async () => {
  const { saved, set } = setup("one/0/a");
  set.mockRejectedValueOnce(new Error("storage unavailable"));
  const changed = { ...state, activeId: "two", groupRevision: 1 };
  expect((await projectGroups(changed)).selected).toBe("b");
  await projectGroups(changed);
  expect(saved.follow).not.toBe("one/0/a");
  expect(set).toHaveBeenCalledTimes(2);
});

it("does not roll back a newer sidebar's activation or capture", async () => {
  const { saved, set } = setup("2:one/0/a");
  await projectGroups(state);
  expect(set).not.toHaveBeenCalled();
  saved.follow = "one/3/a";
  await projectGroups(state);
  expect(set).not.toHaveBeenCalled();
  expect(saved.selected).toBe("b");
});

it("preserves a concurrent group choice while repairing a missing selection", async () => {
  const { saved, set } = setup("one/0/a");
  const original = navigator.locks.request;
  vi.spyOn(navigator.locks, "request").mockImplementation((name, run) => {
    if (name === settingsKey) saved.selected = "ungrouped";
    return original(name, run);
  });
  await projectGroups({ ...state, stashes: [state.stashes[0]] });
  expect(saved.selected).toBe("ungrouped");
  expect(set).not.toHaveBeenCalled();
});
