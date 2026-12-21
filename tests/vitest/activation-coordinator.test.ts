// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import { createCoordinator } from "../../src/SOCStash.Firefox/scripts/activation/coordinator";
import type {
  FirefoxApi,
  Registration,
} from "../../src/SOCStash.Firefox/scripts/activation/firefox";
import {
  covers,
  registrationId,
} from "../../src/SOCStash.Firefox/scripts/activation/plan";

function fixture() {
  const grants = new Set<string>();
  const registrations = new Map<string, Registration>();
  const store: Record<string, unknown> = {};
  const api = {
    permissions: {
      getAll: vi.fn(async () => ({ origins: [...grants] })),
      contains: vi.fn(async ({ origins }) =>
        origins.every((entry: string) =>
          [...grants].some((grant) => covers(grant, entry)),
        ),
      ),
      remove: vi.fn(async ({ origins }) => grants.delete(origins[0])),
    },
    scripting: {
      getRegisteredContentScripts: vi.fn(async () => [
        ...registrations.values(),
      ]),
      registerContentScripts: vi.fn(async (scripts) => {
        for (const script of scripts) registrations.set(script.id, script);
      }),
      unregisterContentScripts: vi.fn(async ({ ids }) => {
        for (const id of ids) registrations.delete(id);
      }),
      executeScript: vi.fn(async () => [{}]),
    },
    storage: {
      local: {
        get: vi.fn(async () => structuredClone(store)),
        set: vi.fn(async (data) => Object.assign(store, structuredClone(data))),
      },
    },
    tabs: { query: vi.fn(async () => [] as { id: number; url: string }[]) },
    webNavigation: {
      getFrame: vi.fn(async () => ({
        documentId: "current",
        url: "https://sub.example.test/other",
      })),
    },
  } satisfies Partial<{ [K in keyof FirefoxApi]: Partial<FirefoxApi[K]> }>;
  return {
    api,
    grants,
    registrations,
    coordinator: createCoordinator(api as unknown as FirefoxApi),
  };
}

const wide = "https://*.example.test/*";
const narrow = "https://sub.example.test/*";

it("does not restore a removed entry when an older permission prompt resolves", async () => {
  const { coordinator, grants, registrations } = fixture();
  await coordinator.request({ type: "activation-save", pattern: narrow });
  await coordinator.request({
    type: "activation-begin",
    pattern: narrow,
    token: "old-prompt",
  });
  await coordinator.request({ type: "activation-remove", pattern: narrow });
  grants.add(narrow);
  expect(
    await coordinator.request({
      type: "activation-save",
      pattern: narrow,
      token: "old-prompt",
      granted: true,
    }),
  ).toEqual([]);
  expect(registrations.size).toBe(0);
  expect(grants.size).toBe(0);
});

it("registers only exactly representable and granted entries, removing stale registrations", async () => {
  const { coordinator, grants, registrations } = fixture();
  grants.add(wide);
  await coordinator.request({
    type: "activation-save",
    pattern: wide,
    granted: true,
  });
  const constrained = "https://sub.example.test/alerts/*";
  const views = await coordinator.request({
    type: "activation-save",
    pattern: constrained,
  });
  expect(views).toContainEqual(
    expect.objectContaining({ pattern: constrained, status: "unsupported" }),
  );
  expect([...registrations.values()].map(({ matches }) => matches)).toEqual([
    [wide],
  ]);
  grants.clear();
  expect(await coordinator.request({ type: "activation-list" })).toContainEqual(
    expect.objectContaining({ pattern: wide, status: "revoked" }),
  );
  expect(registrations.size).toBe(0);
});

it("serializes removal and keeps a grant until the last supported entry using it is removed", async () => {
  const { api, coordinator, grants, registrations } = fixture();
  grants.add(wide);
  await coordinator.request({
    type: "activation-save",
    pattern: wide,
    granted: true,
  });
  await Promise.all([
    coordinator.request({ type: "activation-save", pattern: narrow }),
    coordinator.request({ type: "activation-remove", pattern: wide }),
  ]);
  expect([...registrations.keys()]).toEqual([registrationId(narrow)]);
  expect(api.permissions.remove).not.toHaveBeenCalled();
  await coordinator.request({ type: "activation-remove", pattern: narrow });
  expect(api.permissions.remove).toHaveBeenCalledExactlyOnceWith({
    origins: [wide],
  });
});

it("targets the currently matching document and tears down its connection on entry removal", async () => {
  const { api, coordinator, grants } = fixture();
  grants.add(narrow);
  api.tabs.query.mockResolvedValue([
    { id: 1, url: "https://other.example.test/" },
    { id: 2, url: "https://sub.example.test/" },
  ]);
  await coordinator.request({
    type: "activation-save",
    pattern: narrow,
  });
  expect(api.scripting.executeScript).toHaveBeenCalledExactlyOnceWith({
    target: { tabId: 2, documentIds: ["current"] },
    files: ["js/capture/detection.js", "js/activation/instrumentation.js"],
  });
  const stop = vi.fn();
  const forget = coordinator.connect(
    "https://sub.example.test/",
    "current",
    stop,
  );
  await coordinator.request({ type: "activation-remove", pattern: narrow });
  expect(stop).toHaveBeenCalledOnce();
  forget();
});

it("does not inject if the tab metadata becomes a different site before dispatch", async () => {
  const { api, coordinator, grants } = fixture();
  grants.add(narrow);
  api.tabs.query.mockResolvedValue([
    { id: 2, url: "https://sub.example.test/" },
  ]);
  api.webNavigation.getFrame.mockResolvedValue({
    documentId: "replacement",
    url: "https://other.example.test/",
  });
  await coordinator.request({ type: "activation-save", pattern: narrow });
  expect(api.scripting.executeScript).not.toHaveBeenCalled();
});

it("surfaces and disarms a failed registration rather than reporting it active", async () => {
  const { api, coordinator, grants } = fixture();
  grants.add(narrow);
  api.scripting.registerContentScripts.mockRejectedValueOnce(
    new Error("Fixture failure"),
  );
  await coordinator.request({ type: "activation-save", pattern: narrow });
  expect(await coordinator.request({ type: "activation-list" })).toContainEqual(
    expect.objectContaining({ pattern: narrow, status: "failed" }),
  );
  expect(api.scripting.registerContentScripts).toHaveBeenCalledOnce();
});

it("authorizes a capture only for the current top-level document and live grant", async () => {
  const { coordinator, grants } = fixture();
  const sender = {
    tab: { id: 17 },
    frameId: 0,
    documentId: "current",
    url: "https://sub.example.test/other",
  };
  grants.add(narrow);
  const check = () => coordinator.capture(sender, (authorize) => authorize());

  await expect(check()).resolves.toBe(false);
  await coordinator.request({
    type: "activation-save",
    pattern: narrow,
    granted: true,
  });
  await expect(check()).resolves.toBe(true);
  await expect(
    coordinator.capture({ ...sender, documentId: "replaced" }, (authorize) =>
      authorize(),
    ),
  ).resolves.toBe(false);
  await expect(
    coordinator.capture({ ...sender, frameId: 1 }, (authorize) => authorize()),
  ).resolves.toBe(false);
  grants.clear();
  await expect(check()).resolves.toBe(false);
});

it("checks authorization again after startup work while a capture waits", async () => {
  const { coordinator, grants } = fixture();
  grants.add(narrow);
  await coordinator.request({
    type: "activation-save",
    pattern: narrow,
    granted: true,
  });
  const result = await coordinator.capture(
    {
      tab: { id: 17 },
      frameId: 0,
      documentId: "current",
      url: "https://sub.example.test/other",
    },
    async (authorize) => {
      expect(await authorize()).toBe(true);
      grants.clear();
      return authorize();
    },
  );
  expect(result).toBe(false);
});

const file = (...entries: string[]) => ({
  type: "sites-import" as const,
  raw: JSON.stringify({ schemaVersion: 1, entries }),
});

it("limits file operations to the sidebar, rejecting invalid files before storage", async () => {
  const { coordinator, api } = fixture();
  expect(coordinator.transfer(file(wide), false)).toBeUndefined();
  expect(coordinator.transfer({ type: "sites-export" }, false)).toBeUndefined();
  expect(
    await coordinator.transfer({ type: "sites-import", raw: "{}" }, true),
  ).toMatchObject({ error: "sitesInvalid" });
  expect(api.storage.local.get).not.toHaveBeenCalled();
  expect(api.scripting.getRegisteredContentScripts).not.toHaveBeenCalled();
});

it("serializes imports with saves without persisting pending tokens", async () => {
  const { coordinator, api } = fixture();
  const saving = coordinator.request({
    type: "activation-save",
    pattern: narrow,
    granted: false,
  });
  const pending = coordinator.request({
    type: "activation-begin",
    pattern: narrow,
    token: "keep",
  });
  const input = file(wide, narrow, wide, "file:///x");
  const result = coordinator.transfer(input, true);
  await Promise.all([saving, pending]);
  expect(await result).toEqual({ imported: 1, skipped: 1, duplicates: 2 });
  expect((await api.storage.local.get()).siteActivation).toEqual({
    entries: [{ pattern: narrow, denied: true }, { pattern: wide }],
  });
  expect(await coordinator.transfer(input, true)).toMatchObject({
    imported: 0,
    duplicates: 3,
  });
  expect(api.storage.local.set).toHaveBeenCalledTimes(2);
  expect(
    JSON.parse(
      String(await coordinator.transfer({ type: "sites-export" }, true)),
    ),
  ).toEqual({ schemaVersion: 1, entries: [narrow, wide] });
});

it("keeps a failed save separate from failures after commit", async () => {
  const { coordinator, api } = fixture();
  api.storage.local.set.mockRejectedValueOnce(new Error("quota"));
  await expect(coordinator.transfer(file(wide), true)).rejects.toThrow("quota");
  expect(api.scripting.getRegisteredContentScripts).not.toHaveBeenCalled();
  api.scripting.getRegisteredContentScripts.mockRejectedValueOnce(
    new Error("offline"),
  );
  expect(await coordinator.transfer(file(wide), true)).toMatchObject({
    imported: 1,
    activationFailed: true,
  });
  expect(await coordinator.transfer(file(wide), true)).toMatchObject({
    duplicates: 1,
  });
});

it("reconciles once with local grants, including on restart", async () => {
  const { coordinator, api, grants, registrations } = fixture();
  grants.add(narrow);
  await coordinator.transfer(
    file(narrow, wide, "https://sub.example.test/A"),
    true,
  );
  expect(api.scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(1);
  expect([...registrations.keys()]).toEqual([registrationId(narrow)]);
  grants.clear();
  const restart = createCoordinator(api as unknown as FirefoxApi);
  const views = await restart.request({ type: "activation-list" }, true);
  expect(views.map((v) => v.status)).toEqual([
    "revoked",
    "revoked",
    "unsupported",
  ]);
  expect(registrations.size).toBe(0);
});

it("commits both denied shorthand entries in one write after the permission outcome", async () => {
  const { coordinator, api } = fixture();
  const prompt = { pattern: "example.test", token: "prompt" };
  await coordinator.request({ type: "activation-begin", ...prompt });
  expect(api.storage.local.set).not.toHaveBeenCalled();
  const views = await coordinator.request({
    type: "activation-save",
    ...prompt,
    granted: false,
  });
  expect(views).toMatchObject([
    { pattern: wide, status: "denied" },
    { pattern: "http://*.example.test/*", status: "denied" },
  ]);
  expect(api.storage.local.set).toHaveBeenCalledOnce();
  expect(api.scripting.registerContentScripts).not.toHaveBeenCalled();
});

it("respects removal of one scheme while a shorthand prompt is open", async () => {
  const { coordinator, grants } = fixture();
  const prompt = { pattern: "example.test", token: "prompt" };
  const http = "http://*.example.test/*";
  await coordinator.request({ type: "activation-save", pattern: wide });
  await coordinator.request({ type: "activation-begin", ...prompt });
  await coordinator.request({ type: "activation-remove", pattern: wide });
  grants.add(wide);
  grants.add(http);
  const views = await coordinator.request({
    type: "activation-save",
    ...prompt,
    granted: true,
  });
  expect(views).toMatchObject([{ pattern: http, status: "active" }]);
  expect([...grants]).toEqual([http]);
});

it("replaces a broader registration with the same ID and retains the corrected definition", async () => {
  const { coordinator, api, grants, registrations } = fixture();
  grants.add(narrow);
  await coordinator.request({ type: "activation-save", pattern: narrow });
  const registered = registrations.get(registrationId(narrow))!;
  registered.matches = [wide];
  await coordinator.request({ type: "activation-list" });
  expect(
    api.scripting.unregisterContentScripts,
  ).toHaveBeenCalledExactlyOnceWith({ ids: [registered.id] });
  expect(registrations.get(registered.id)).toMatchObject({
    matches: [narrow],
    allFrames: false,
    persistAcrossSessions: false,
    runAt: "document_idle",
  });
  await coordinator.request({ type: "activation-list" });
  expect(api.scripting.registerContentScripts).toHaveBeenCalledTimes(2);
});

it("dispatches once to an open top-level document when permission returns", async () => {
  const { coordinator, api, grants } = fixture();
  api.tabs.query.mockResolvedValue([
    { id: 2, url: "https://sub.example.test/" },
  ]);
  await coordinator.request({ type: "activation-save", pattern: narrow });
  expect(api.scripting.executeScript).not.toHaveBeenCalled();
  grants.add(narrow);
  await coordinator.request({ type: "activation-list" }, true);
  await coordinator.request({ type: "activation-list" }, true);
  expect(api.scripting.executeScript).toHaveBeenCalledOnce();
});

it("reports an unavailable binding instead of injecting by tab ID", async () => {
  const { coordinator, api, grants, registrations } = fixture();
  api.tabs.query.mockResolvedValue([
    { id: 2, url: "https://sub.example.test/" },
  ]);
  api.webNavigation.getFrame.mockResolvedValue({
    documentId: "",
    url: "https://sub.example.test/",
  });
  grants.add(narrow);
  const views = await coordinator.request({
    type: "activation-save",
    pattern: narrow,
  });
  expect(views).toMatchObject([{ pattern: narrow, status: "failed" }]);
  expect(registrations.size).toBe(0);
  expect(api.scripting.executeScript).not.toHaveBeenCalled();
});

it("forgets an interrupted dispatch when access is revoked before a connection opens", async () => {
  const { coordinator, api, grants } = fixture();
  api.tabs.query.mockResolvedValue([
    { id: 2, url: "https://sub.example.test/" },
  ]);
  grants.add(narrow);
  await coordinator.request({ type: "activation-save", pattern: narrow });
  grants.clear();
  await coordinator.request({ type: "activation-list" });
  grants.add(narrow);
  await coordinator.request({ type: "activation-list" }, true);
  expect(api.scripting.executeScript).toHaveBeenCalledTimes(2);
});
