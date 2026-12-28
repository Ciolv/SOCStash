// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import type { Port } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import { renamePort } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/rename-session.js";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  backgroundOrder: vi.fn(),
  capturePage: vi.fn(),
  connect: vi.fn(),
  request: vi.fn(),
}));
vi.mock("../../src/SOCStash.Browser.Firefox/scripts/stashes/store.js", () => ({
  dispatch: mocks.dispatch,
  backgroundOrder: mocks.backgroundOrder,
}));
vi.mock(
  "../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator.js",
  () => ({
    instrumentationPort: "instrumentation",
    createCoordinator: () => ({
      capturePage: mocks.capturePage,
      request: mocks.request,
      connect: mocks.connect,
    }),
  }),
);

afterEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function handler(appearance = "system", toastPosition = "bottom-right") {
  let listener: (
    message: unknown,
    sender: unknown,
  ) => Promise<unknown> | undefined = () => undefined;
  const event = () => ({ addListener: vi.fn() });
  const recoveries = new Map<string, unknown>();
  vi.stubGlobal("browser", {
    commands: { onCommand: event(), onChanged: event() },
    tabs: { onActivated: event(), onRemoved: event() },
    webNavigation: { onBeforeNavigate: event() },
    runtime: {
      onMessage: {
        addListener: (value: typeof listener) => {
          listener = value;
        },
      },
      onConnect: { addListener: vi.fn() },
      onStartup: event(),
      onInstalled: event(),
      getURL: (path: string) =>
        `moz-extension://fixture/${path.replace(/^\//u, "")}`,
      sendMessage: vi.fn().mockResolvedValue(undefined),
    },
    permissions: { onAdded: event(), onRemoved: event() },
    storage: {
      onChanged: event(),
      local: {
        get: async () => ({ "socstash.appearance": appearance, toastPosition }),
      },
      session: {
        get: async (key: string) => ({ [key]: recoveries.get(key) }),
        set: async (entries: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(entries))
            recoveries.set(key, value);
        },
        remove: async (key: string) => {
          recoveries.delete(key);
        },
      },
    },
  });
  await import("../../src/SOCStash.Browser.Firefox/scripts/activation/background.js");
  return listener;
}

it("shares the saved appearance and live changes only with active documents", async () => {
  await handler("dark", "top-left");
  const connect = vi.mocked(browser.runtime.onConnect.addListener).mock
    .calls[0][0];
  const change = vi.mocked(browser.storage.onChanged.addListener).mock
    .calls[0][0];
  const url = "https://example.test/";
  const postMessage = vi.fn();
  connect({
    name: "instrumentation",
    sender: { url, documentId: "doc", frameId: 0, tab: { id: 1 } },
    postMessage,
    disconnect: vi.fn(),
    onMessage: { addListener: vi.fn() },
    onDisconnect: { addListener: vi.fn() },
  });
  const authorize = mocks.connect.mock.calls[0][3];
  authorize(url);
  expect(postMessage).toHaveBeenLastCalledWith({ type: "refresh-fields" });
  expect(postMessage).toHaveBeenNthCalledWith(
    postMessage.mock.calls.length - 1,
    {
      type: "capture-ready",
      url,
      theme: "dark",
      position: "top-left",
    },
  );
  change({ "socstash.appearance": { newValue: "light" } }, "local");
  expect(postMessage).toHaveBeenLastCalledWith({
    type: "capture-theme",
    theme: "light",
  });
  change({ toastPosition: { newValue: "top-right" } }, "local");
  expect(postMessage).toHaveBeenLastCalledWith({
    type: "capture-position",
    position: "top-right",
  });
  authorize(undefined);
  postMessage.mockClear();
  change(
    { "socstash.appearance": {}, toastPosition: { newValue: "unknown" } },
    "local",
  );
  expect(postMessage).not.toHaveBeenCalled();
  authorize(url);
  expect(postMessage).toHaveBeenLastCalledWith({ type: "refresh-fields" });
  expect(postMessage).toHaveBeenNthCalledWith(
    postMessage.mock.calls.length - 1,
    {
      type: "capture-ready",
      url,
      theme: "system",
      position: "bottom-right",
    },
  );
});

it("routes activation commands and reconciles startup, grants, revocation, and settings changes", async () => {
  mocks.request.mockResolvedValue([]);
  const message = await handler();
  const command = {
    type: "activation-remove",
    pattern: "https://example.test/*",
  };
  expect(message(command, { url: "https://example.test/" })).toBeUndefined();
  expect(mocks.request).not.toHaveBeenCalled();
  mocks.dispatch.mockResolvedValue({ changed: false });
  await expect(
    message(command, { url: browser.runtime.getURL("index.html") }),
  ).resolves.toEqual([]);
  expect(mocks.request).toHaveBeenCalledExactlyOnceWith(command);
  mocks.request.mockClear();

  const start = vi.mocked(browser.runtime.onStartup.addListener).mock
    .calls[0][0];
  const install = vi.mocked(browser.runtime.onInstalled.addListener).mock
    .calls[0][0];
  const grant = vi.mocked(browser.permissions.onAdded.addListener).mock
    .calls[0][0];
  const revoke = vi.mocked(browser.permissions.onRemoved.addListener).mock
    .calls[0][0];
  const change = vi.mocked(browser.storage.onChanged.addListener).mock
    .calls[0][0];
  change({ siteActivation: {} }, "session");
  change({ unrelated: {} }, "local");
  expect(mocks.request).not.toHaveBeenCalled();
  start();
  install();
  grant();
  revoke();
  change({ siteActivation: {} }, "local");
  expect(mocks.request.mock.calls).toEqual([
    ...Array(3).fill([{ type: "activation-list" }, true]),
    ...Array(2).fill([{ type: "activation-list" }]),
  ]);
});

const request = {
  type: "stash-append-detected",
  detectedDraft: {
    key: "Source IP",
    value: "1",
    sourceUrl: "spoofed",
    pageTitle: "Fixture",
  },
};

it("uses the verified frame URL and the authorization callback at dispatch", async () => {
  const listener = await handler();
  const authorize = vi.fn().mockResolvedValue(true);
  mocks.capturePage.mockImplementation((_sender, _expected, action) =>
    action("https://example.test/verified", authorize),
  );
  mocks.dispatch.mockResolvedValue({
    changed: true,
    status: "Saved",
    stashNumber: 1,
  });
  await listener(request, { url: "https://example.test/" });
  expect(mocks.capturePage).toHaveBeenCalledWith(
    { url: "https://example.test/" },
    request.detectedDraft.sourceUrl,
    expect.any(Function),
  );
  expect(mocks.dispatch).toHaveBeenCalledOnce();
  expect(mocks.dispatch.mock.calls[0][0].detectedDraft.sourceUrl).toBe(
    "https://example.test/verified",
  );
  expect(mocks.dispatch.mock.calls[0][1]).toBe(authorize);
});

it.each(["stash-append", "stash-append-detected", "observe-fields"])(
  "%s keeps its place ahead of a stash switch while group resolution loads",
  async (type) => {
    const listener = await handler();
    const url = "https://example.test/verified";
    const groups = [
      { id: "wide", pattern: "https://example.test/*" },
      { id: "specific", pattern: url },
    ];
    const started = Promise.withResolvers<void>();
    const ready = Promise.withResolvers<() => number[]>();
    mocks.backgroundOrder.mockImplementation(() => {
      started.resolve();
      return ready.promise;
    });
    const authorize = vi.fn().mockResolvedValue(true);
    mocks.capturePage.mockImplementation((_sender, _expected, action) =>
      action(url, authorize),
    );
    Object.assign(browser.storage.local, {
      get: async () => ({ socstashSettings: { groups } }),
    });
    Object.assign(browser.tabs, {
      get: async () => ({ active: true, url, windowId: 1 }),
    });
    Object.assign(browser, {
      windows: { getCurrent: async () => ({ id: 1, focused: true }) },
    });
    mocks.dispatch.mockImplementation(async (_command, check) => {
      if (check && !(await check())) throw new Error("authorization lost");
      return { changed: false };
    });

    const capture = listener(
      { ...request, type, url, draft: request.detectedDraft },
      { tab: { id: 1 } },
    );
    await started.promise;
    const select = listener(
      { type: "stash-select", id: "next" },
      { url: browser.runtime.getURL("index.html") },
    );
    expect(authorize).not.toHaveBeenCalled();
    ready.resolve(() => [1, 0]);
    await Promise.all([capture, select]);
    expect(mocks.dispatch.mock.calls.map(([command]) => command.type)).toEqual([
      type === "observe-fields" ? "stash-insights" : type,
      "stash-select",
    ]);
    expect(mocks.dispatch.mock.calls[0][0].insight.group).toBe("specific");
    expect(authorize).toHaveBeenCalledOnce();
  },
);

it("does not write when authorization is absent or retry an interrupted write", async () => {
  const listener = await handler();
  mocks.capturePage.mockRejectedValueOnce(
    new Error("Capture is not authorized."),
  );
  await expect(
    listener(request, { url: "https://example.test/" }),
  ).rejects.toThrow("not authorized");
  expect(mocks.dispatch).not.toHaveBeenCalled();
  mocks.capturePage.mockImplementation((_sender, _expected, action) =>
    action("https://example.test/verified", () => Promise.resolve(true)),
  );
  mocks.dispatch.mockRejectedValue(new Error("interrupted"));
  await expect(
    listener(request, { url: "https://example.test/" }),
  ).rejects.toThrow("interrupted");
  expect(mocks.dispatch).toHaveBeenCalledOnce();
});

it.each(["stash-delete", "stash-restore", "stash-clear"])(
  "%s only notifies other views after a committed change",
  async (type) => {
    const listener = await handler();
    const sender = { url: "moz-extension://fixture/index.html" };
    const command = { type, id: "stash" };
    const notify = browser.runtime.sendMessage;
    const committed = Promise.withResolvers<unknown>();
    mocks.dispatch.mockReturnValueOnce(committed.promise);
    expect(listener(command, { url: "https://example.test/" })).toBeUndefined();
    expect(mocks.dispatch).not.toHaveBeenCalled();

    const pending = listener(command, sender);
    expect(notify).not.toHaveBeenCalled();
    const removedPair = type === "stash-delete" ? { seq: 1 } : undefined;
    committed.resolve({
      changed: true,
      state: {},
      status: "Saved",
      removedPair,
    });
    await expect(pending).resolves.toMatchObject({
      status: "Saved",
      removedPair,
    });
    expect(notify).toHaveBeenCalledExactlyOnceWith({ type: "stash-changed" });

    mocks.dispatch.mockResolvedValueOnce({
      changed: false,
      status: "Conflict",
    });
    await expect(listener(command, sender)).resolves.toMatchObject({
      status: "Conflict",
    });
    mocks.dispatch.mockRejectedValueOnce(new Error("aborted"));
    await expect(listener(command, sender)).rejects.toThrow("aborted");
    expect(notify).toHaveBeenCalledOnce();
  },
);

it.each(["stash-append", "stash-append-detected"] as const)(
  "%s only returns the captured stash label and not other investigation state",
  async (type) => {
    const listener = await handler();
    mocks.capturePage.mockImplementation((_sender, _expected, action) =>
      action("https://example.test/verified", () => Promise.resolve(true)),
    );
    mocks.dispatch.mockResolvedValue({
      state: { activeId: "do not forward" },
      changed: false,
      status: "Duplicate",
      stashNumber: 2,
      stashName: "<Literal {2}>",
      initialized: false,
    });
    await expect(
      listener(
        type === "stash-append"
          ? { type, draft: request.detectedDraft }
          : request,
        { url: "https://example.test/" },
      ),
    ).resolves.toEqual({
      status: "Duplicate",
      stashNumber: 2,
      stashName: "<Literal {2}>",
      initialized: false,
    });
  },
);

it("only accepts sidebar rename ports and notifies other views after a committed rename", async () => {
  await handler();
  const connect = vi.mocked(browser.runtime.onConnect.addListener).mock
    .calls[0][0];
  const port = {
    name: renamePort,
    sender: { url: "https://example.test/" },
    disconnect: vi.fn(),
    postMessage: vi.fn(),
    onMessage: { addListener: vi.fn<Port["onMessage"]["addListener"]>() },
    onDisconnect: { addListener: vi.fn<Port["onDisconnect"]["addListener"]>() },
  };
  connect(port);
  expect(port.disconnect).toHaveBeenCalledOnce();
  expect(port.onMessage.addListener).not.toHaveBeenCalled();

  connect({ ...port, sender: { url: browser.runtime.getURL("index.html") } });
  const send = port.onMessage.addListener.mock.calls[0][0];
  send({
    type: "begin-rename",
    id: "stash",
    windowId: 7,
    name: "original",
    expectedName: "original",
  });
  mocks.dispatch.mockResolvedValueOnce({ changed: false, status: "Conflict" });
  send({ type: "save-rename", name: "stale" });
  await vi.waitFor(() =>
    expect(port.postMessage).toHaveBeenLastCalledWith({
      type: "rename-result",
      status: "Conflict",
    }),
  );
  expect(browser.runtime.sendMessage).not.toHaveBeenCalled();

  mocks.dispatch.mockResolvedValueOnce({ changed: true, status: "Saved" });
  send({ type: "save-rename", name: "latest" });
  await vi.waitFor(() =>
    expect(port.postMessage).toHaveBeenLastCalledWith({
      type: "rename-result",
      status: "Saved",
    }),
  );
  expect(mocks.dispatch.mock.lastCall?.[0]).toEqual({
    type: "stash-rename",
    id: "stash",
    rename: { expectedName: "original", name: "latest" },
  });
  expect(browser.runtime.sendMessage).toHaveBeenCalledExactlyOnceWith({
    type: "stash-changed",
  });
});

it("only returns a close-time recovery to the sidebar for the editing window", async () => {
  const receive = await handler();
  const connect = vi.mocked(browser.runtime.onConnect.addListener).mock
    .calls[0][0];
  const sender = { url: browser.runtime.getURL("index.html") };
  const port = {
    name: renamePort,
    sender,
    disconnect: vi.fn(),
    postMessage: vi.fn(),
    onMessage: { addListener: vi.fn<Port["onMessage"]["addListener"]>() },
    onDisconnect: { addListener: vi.fn<Port["onDisconnect"]["addListener"]>() },
  };
  connect(port);
  port.onMessage.addListener.mock.calls[0][0]({
    type: "begin-rename",
    id: "stash",
    windowId: 7,
    name: "draft",
    expectedName: "original",
  });
  mocks.dispatch.mockResolvedValueOnce({ changed: false, status: "Conflict" });
  port.onDisconnect.addListener.mock.calls[0][0]();
  const request = { type: "take-rename-recovery", windowId: 7 };
  expect(receive(request, { url: "https://example.test/" })).toBeUndefined();
  await expect(
    receive({ ...request, windowId: 8 }, sender),
  ).resolves.toBeUndefined();
  await expect(receive(request, sender)).resolves.toEqual({
    stashId: "stash",
    expectedName: "original",
    name: "draft",
    status: "Conflict",
  });
  await expect(receive(request, sender)).resolves.toBeUndefined();
});

it("rechecks the active window, exact tab and grant before observing the live document", async () => {
  const receive = await handler();
  let active = true;
  let focused = true;
  let granted = true;
  const url = "https://example.test/record";
  const sender = { url, tab: { id: 8 }, documentId: "current", frameId: 0 };
  browser.tabs.get = async () => ({ active, url, windowId: 2 });
  browser.windows = { getCurrent: async () => ({ id: 2, focused }) };
  const action = { type: "observe-fields", url };
  const plan = { token: "plan", highlight: [], automatic: [], added: 0 };
  mocks.capturePage.mockImplementation((_sender, _expected, job) =>
    job(url, async () => granted),
  );
  mocks.dispatch.mockResolvedValue({
    state: { insights: "private", stashes: [{ name: "private" }] },
    plan,
    changed: false,
  });
  await expect(receive(action, sender)).resolves.toEqual(plan);
  const [command, authorize] = mocks.dispatch.mock.calls[0];
  expect(command.insight.group).toBe("");
  expect(await authorize()).toBe(true);
  focused = false;
  expect(await authorize()).toBe(false);
  focused = true;
  active = false;
  expect(await authorize()).toBe(false);
  active = true;
  granted = false;
  expect(await authorize()).toBe(false);
  granted = true;
  browser.tabs.get = async () => ({ active, url: url + "?other", windowId: 2 });
  expect(await authorize()).toBe(false);
  expect(
    receive({ type: "stash-insights", insight: { action: "reset" } }, sender),
  ).toBeUndefined();
  expect(mocks.dispatch).toHaveBeenCalledOnce();
});
