// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import { createCoordinator } from "../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator";
import type {
  FirefoxApi,
  Registration,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox";
import {
  covers,
  registrationId,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/plan";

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

it("registers a checker only on granted hosts, removing stale registrations", async () => {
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
    expect.objectContaining({ pattern: constrained, status: "active" }),
  );
  expect([...registrations.values()].map(({ matches }) => matches)).toEqual([
    [wide],
    [narrow],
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
    files: ["js/activation/url-gate.js"],
  });
  const stop = vi.fn();
  const forget = coordinator.connect(
    "https://sub.example.test/",
    "current",
    stop,
    vi.fn(),
    2,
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

async function confirmImport(
  coordinator: ReturnType<typeof fixture>["coordinator"],
  input: ReturnType<typeof file>,
) {
  const result = await coordinator.transfer(input, true);
  if (!result || typeof result === "string" || !("preview" in result))
    throw new Error("Missing preview");
  return coordinator.transfer(
    { ...input, confirmed: JSON.stringify(result.preview) },
    true,
  );
}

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
  const result = confirmImport(coordinator, input);
  await Promise.all([saving, pending]);
  expect(await result).toEqual({ imported: 1, skipped: 1, duplicates: 2 });
  expect((await api.storage.local.get()).siteActivation).toEqual({
    entries: [{ pattern: narrow, denied: true }, { pattern: wide }],
  });
  expect(await confirmImport(coordinator, input)).toMatchObject({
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
  await expect(confirmImport(coordinator, file(wide))).rejects.toThrow("quota");
  expect(api.scripting.getRegisteredContentScripts).not.toHaveBeenCalled();
  api.scripting.getRegisteredContentScripts.mockRejectedValueOnce(
    new Error("offline"),
  );
  expect(await confirmImport(coordinator, file(wide))).toMatchObject({
    imported: 1,
    activationFailed: true,
  });
  expect(await confirmImport(coordinator, file(wide))).toMatchObject({
    duplicates: 1,
  });
});

it("reconciles once with local grants, including on restart", async () => {
  const { coordinator, api, grants, registrations } = fixture();
  grants.add(narrow);
  await confirmImport(
    coordinator,
    file(narrow, wide, "https://sub.example.test/A"),
  );
  expect(api.scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(1);
  expect([...registrations.keys()]).toEqual([registrationId(narrow)]);
  grants.clear();
  const restart = createCoordinator(api as unknown as FirefoxApi);
  const views = await restart.request({ type: "activation-list" }, true);
  expect(views.map((v) => v.status)).toEqual(["revoked", "revoked", "revoked"]);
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

it("checks existing and new routes against the port, path, query and current document", async () => {
  const { coordinator, api, grants, registrations } = fixture();
  const pattern = "https://sub.example.test:8443/record/*?case=Blue";
  const url = "https://sub.example.test:8443/record/2?case=Blue";
  const sender = { url, documentId: "current", tab: { id: 2 }, frameId: 0 };
  grants.add(narrow);
  api.tabs.query.mockResolvedValue([
    { id: 2, url: "https://sub.example.test/private" },
  ]);
  await coordinator.request({ type: "activation-save", pattern });
  expect([...registrations.values()]).toMatchObject([
    { matches: [narrow], js: ["js/activation/url-gate.js"] },
  ]);
  expect(api.scripting.executeScript).toHaveBeenCalledOnce();
  const ready = vi.fn();
  const stop = vi.fn();
  coordinator.connect(
    "https://sub.example.test/other",
    "current",
    stop,
    ready,
    2,
  );
  await coordinator.request({ type: "activation-list" });
  expect(ready).toHaveBeenLastCalledWith(undefined);
  expect(api.scripting.executeScript).toHaveBeenCalledOnce();
  const frame = { documentId: "current", url };
  api.webNavigation.getFrame.mockResolvedValue(frame);
  await coordinator.navigate(2);
  expect(ready).toHaveBeenLastCalledWith(url);
  expect(api.scripting.executeScript).toHaveBeenLastCalledWith({
    target: { tabId: 2, documentIds: ["current"] },
    files: ["js/capture/detection.js", "js/activation/instrumentation.js"],
  });
  const authorize = () => coordinator.capture(sender, (check) => check());
  expect(await authorize()).toBe(true);
  for (const other of [
    url.replace(":8443", ""),
    url.replace("Blue", "blue"),
    url + "&x",
  ]) {
    frame.url = other;
    await coordinator.navigate(2);
    expect(ready).toHaveBeenLastCalledWith(undefined);
    expect(await authorize()).toBe(false);
    expect(await coordinator.hasCaptureGrant(other)).toBe(false);
    expect(await coordinator.hasSiteGrant(other)).toBe(false);
  }
  frame.url = url;
  await coordinator.navigate(2);
  expect(ready).toHaveBeenLastCalledWith(url);
  expect(api.scripting.executeScript).toHaveBeenCalledTimes(2);
  await coordinator.request({
    type: "activation-save",
    pattern: narrow + "/other",
  });
  await coordinator.request({ type: "activation-remove", pattern });
  expect(ready).toHaveBeenLastCalledWith(undefined);
  expect(grants.has(narrow)).toBe(true);
  grants.clear();
  await coordinator.request({ type: "activation-list" });
  expect(stop).toHaveBeenCalledOnce();
});

it("refuses a stale capture even if the replacement route also matches", async () => {
  const { coordinator, grants } = fixture();
  grants.add(narrow);
  await coordinator.request({ type: "activation-save", pattern: narrow });
  const sender = {
    url: "https://sub.example.test/before",
    documentId: "current",
    tab: { id: 2 },
    frameId: 0,
  };
  expect(await coordinator.capture(sender, (check) => check())).toBe(false);
});

it("does not grant capture if the route changes while loading tools", async () => {
  const { coordinator, api, grants } = fixture();
  grants.add(narrow);
  const pattern = "https://sub.example.test/other";
  await coordinator.request({ type: "activation-save", pattern });
  api.scripting.executeScript.mockImplementationOnce(async () => {
    api.webNavigation.getFrame.mockResolvedValue({
      documentId: "current",
      url: "https://sub.example.test/private",
    });
    return [{}];
  });
  const ready = vi.fn();
  coordinator.connect(pattern, "current", vi.fn(), ready, 2);
  await coordinator.navigate(2);
  expect(ready).toHaveBeenCalled();
  expect(ready.mock.calls.every(([url]) => url === undefined)).toBe(true);
});

it("disarms a failed capture tool injection until explicit retry", async () => {
  const { api, grants } = fixture();
  const reportFailure = vi.fn();
  const coordinator = createCoordinator(
    api as unknown as FirefoxApi,
    reportFailure,
  );
  grants.add(narrow);
  const pattern = "https://sub.example.test/other";
  await coordinator.request({ type: "activation-save", pattern });
  api.scripting.executeScript.mockRejectedValueOnce(new Error("load failed"));
  const ready = vi.fn();
  coordinator.connect(pattern, "current", vi.fn(), ready, 2);
  await coordinator.navigate(2);
  expect(await coordinator.request({ type: "activation-list" })).toEqual([
    { pattern, status: "failed" },
  ]);
  expect(reportFailure).toHaveBeenCalledOnce();
  expect(ready).toHaveBeenLastCalledWith(undefined);
  expect(api.scripting.executeScript).toHaveBeenCalledOnce();
  expect(await coordinator.hasCaptureGrant(pattern)).toBe(false);
  expect(
    await coordinator.request({ type: "activation-save", pattern }),
  ).toEqual([{ pattern, status: "active" }]);
});

it("shares one host checker across ports, keeps both constraints on restart and releases the final grant", async () => {
  const { coordinator, api, registrations, grants } = fixture();
  grants.add(narrow);
  const first = "https://sub.example.test:8443/path";
  const second = "https://sub.example.test:9443/path";
  await confirmImport(coordinator, file(first, second));
  expect(registrations.size).toBe(1);
  const restart = createCoordinator(api as unknown as FirefoxApi);
  await restart.request({ type: "activation-list" }, true);
  expect(await restart.hasCaptureGrant(first)).toBe(true);
  expect(await restart.hasCaptureGrant(second)).toBe(true);
  expect(await restart.hasCaptureGrant("https://sub.example.test/path")).toBe(
    false,
  );
  await restart.request({ type: "activation-remove", pattern: first });
  expect(await restart.hasCaptureGrant(first)).toBe(false);
  expect(registrations.size).toBe(1);
  expect(grants.has(narrow)).toBe(true);
  await restart.request({ type: "activation-remove", pattern: second });
  expect(registrations.size).toBe(0);
  expect(grants.size).toBe(0);
});

it("stops a live gate when the current authorization cannot be read", async () => {
  const { coordinator, api, grants } = fixture();
  grants.add(narrow);
  await coordinator.request({ type: "activation-save", pattern: narrow });
  const stop = vi.fn();
  const ready = vi.fn();
  coordinator.connect(
    "https://sub.example.test/other",
    "current",
    stop,
    ready,
    2,
  );
  await coordinator.navigate(2);
  expect(ready).toHaveBeenLastCalledWith("https://sub.example.test/other");
  api.storage.local.get.mockRejectedValueOnce(new Error("unavailable"));
  await expect(
    coordinator.request({ type: "activation-list" }),
  ).rejects.toThrow("unavailable");
  expect(stop).toHaveBeenCalledOnce();
});

it("previews without changes and refreshes after a grant or concurrent addition", async () => {
  const { coordinator, grants, api } = fixture();
  const input = file(narrow, narrow, "file:///x");
  const counts = { imported: 1, skipped: 1, duplicates: 1 };
  const preview = { counts, sites: [{ pattern: narrow, active: false }] };
  expect(await coordinator.transfer(input, true)).toEqual({ preview });
  grants.add(narrow);
  const active = { counts, sites: [{ pattern: narrow, active: true }] };
  expect(
    await coordinator.transfer(
      { ...input, confirmed: JSON.stringify(preview) },
      true,
    ),
  ).toEqual({ preview: active });
  expect(api.storage.local.set).not.toHaveBeenCalled();
  expect(api.scripting.getRegisteredContentScripts).not.toHaveBeenCalled();
  await confirmImport(coordinator, input);
  expect(
    await coordinator.transfer(
      { ...input, confirmed: JSON.stringify(active) },
      true,
    ),
  ).toEqual({
    preview: { counts: { imported: 0, skipped: 1, duplicates: 2 }, sites: [] },
  });
  expect(api.storage.local.set).toHaveBeenCalledTimes(1);
});

it.each([
  {
    change: "fragment",
    initial: "/app/security/alerts#first",
    suffix: "#details",
  },
  {
    change: "path and query",
    initial: "/app/discover",
    suffix: "?timeline=" + "a".repeat(9000) + "#flyout",
  },
])(
  "accepts a current capture after a $change update within the same document",
  async ({ initial, suffix }) => {
    const { coordinator, grants, api } = fixture();
    grants.add(narrow);
    const route = "https://sub.example.test/app/security/alerts";
    const sourceUrl = route + suffix;
    const sender = {
      url: "https://sub.example.test" + initial,
      documentId: "current",
      tab: { id: 2 },
      frameId: 0,
    };
    await coordinator.request({
      type: "activation-save",
      pattern: route + "*",
    });
    const frame = { documentId: sender.documentId, url: sourceUrl };
    api.webNavigation.getFrame.mockResolvedValue(frame);

    const saved = await coordinator.capturePage(
      sender,
      sourceUrl,
      async (url, authorize) => {
        expect(await authorize()).toBe(true);
        return url;
      },
    );
    expect(saved).toBe(sourceUrl);
  },
);

it("does not accept stale, missing or forged capture metadata", async () => {
  const { coordinator, grants, api } = fixture();
  grants.add(narrow);
  const url = "https://sub.example.test/other?case=Blue#row";
  const sender = { url, documentId: "current", tab: { id: 2 }, frameId: 0 };
  await coordinator.request({
    type: "activation-save",
    pattern: url.split("#")[0],
  });
  const frame = { documentId: sender.documentId, url };
  api.webNavigation.getFrame.mockResolvedValue(frame);
  const save = vi.fn();
  for (const claimed of [
    undefined,
    "",
    url + "2",
    url.replace("Blue", "blue"),
    "https://elsewhere.test/",
  ]) {
    await expect(
      coordinator.capturePage(sender, claimed, save),
    ).rejects.toThrow();
  }
  for (const other of [
    { url: undefined },
    { url: "https://elsewhere.test/" },
    { frameId: 1 },
    { documentId: "old" },
    { tab: {} },
  ]) {
    await expect(
      coordinator.capturePage({ ...sender, ...other }, url, save),
    ).rejects.toThrow();
  }
  for (const other of [
    url.replace("Blue", "blue"),
    url.replace("other", "private"),
  ]) {
    frame.url = other;
    await expect(
      coordinator.capturePage(sender, other, save),
    ).rejects.toThrow();
  }
  expect(save).not.toHaveBeenCalled();
});

it("rechecks the original capture before writing even on a host-wide grant", async () => {
  const { coordinator, grants, api } = fixture();
  grants.add(narrow);
  const url = "https://sub.example.test/other?case=Blue#row";
  const sender = { url, documentId: "current", tab: { id: 2 }, frameId: 0 };
  await coordinator.request({ type: "activation-save", pattern: narrow });
  const frame = { documentId: sender.documentId, url };
  api.webNavigation.getFrame.mockResolvedValue(frame);
  await coordinator.capturePage(sender, url, async (_, authorize) => {
    frame.url = url + "2";
    expect(await authorize()).toBe(false);
    frame.url = url;
    frame.documentId = "replaced";
    expect(await authorize()).toBe(false);
    frame.documentId = sender.documentId;
    grants.clear();
    expect(await authorize()).toBe(false);
  });
});
