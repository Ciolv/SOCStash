// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import type {
  FirefoxApi,
  Port,
} from "../../src/SOCStash.Firefox/scripts/activation/firefox.js";
import {
  observeResume,
  readResumeSettings,
  saveResumeSettings,
  type ResumeMessage,
} from "../../src/SOCStash.Firefox/scripts/stashes/resume.js";

const page = {
  documentId: "doc",
  tabId: 8,
  frameId: 0,
  url: "https://host.test/record?q=1#A",
};
function signal<T>() {
  const listeners = new Set<(event: T) => unknown>();
  return {
    addListener: (listener: (event: T) => unknown) => listeners.add(listener),
    removeListener: (listener: (event: T) => unknown) =>
      listeners.delete(listener),
    fire: async (event: T) =>
      Promise.all([...listeners].map((listener) => listener(event))),
    listeners,
  };
}
function setup() {
  const values: Record<string, unknown> = {};
  const storage = {
    get: async (key: string) => ({ [key]: values[key] }),
    set: async (changes: Record<string, unknown>) => {
      Object.assign(values, changes);
    },
    remove: async (key: string) => {
      delete values[key];
    },
  };
  const frame = { ...page };
  const active = signal<typeof page>();
  const committed = signal<typeof page>();
  const history = signal<typeof page>();
  const api = {
    storage: { local: storage, session: storage },
    tabs: {
      get: async () => ({ url: frame.url }),
      onActivated: active,
      onRemoved: signal<number>(),
      create: async () => ({ id: page.tabId }),
    },
    webNavigation: {
      getFrame: async () => ({ ...frame }),
      onCommitted: committed,
      onHistoryStateUpdated: history,
    },
    i18n: { getMessage: () => "Stash {0}" },
  };
  vi.stubGlobal("browser", api);
  vi.stubGlobal("navigator", {
    locks: { request: (_key: string, run: () => Promise<void>) => run() },
  });
  const allowed = vi.fn().mockResolvedValue(true);
  const run = vi.fn().mockResolvedValue({
    offer: { id: "secret", number: 3, count: 4, activity: "now" },
  });
  const postMessage = vi.fn();
  const receive = signal<ResumeMessage>();
  const port = {
    sender: { tab: { id: page.tabId }, documentId: page.documentId },
    postMessage,
    onMessage: receive,
    onDisconnect: signal<void>(),
  } as unknown as Port;
  const instruments = new Map<string, Set<Port>>();
  const resume = observeResume(
    api as unknown as FirefoxApi,
    allowed,
    { run } as unknown as Parameters<typeof observeResume>[2],
    instruments,
  );
  const connect = () => {
    instruments.set(page.documentId, new Set([port]));
    resume.connect(port);
    return resume.refresh();
  };
  const answer = async (action: "activate" | "later" | "mute") => {
    await receive.fire({
      type: "resume-answer",
      action,
      token: postMessage.mock.calls[0][0].token,
    });
    await resume.refresh();
  };
  return {
    frame,
    active,
    committed,
    history,
    allowed,
    run,
    postMessage,
    connect,
    answer,
    resume,
    values,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("waits for the authorized port and sends only the display fields once", async () => {
  const { committed, connect, postMessage, active, run, answer } = setup();
  await committed.fire(page);
  expect(run).not.toHaveBeenCalled();
  await connect();
  await active.fire(page);
  expect(postMessage).toHaveBeenCalledExactlyOnceWith({
    type: "resume-banner",
    token: expect.any(String),
    label: "Stash 3",
    count: 4,
    activity: "now",
  });
  await answer("activate");
  expect(run).toHaveBeenLastCalledWith(
    { type: "stash-resume", creationUrl: page.url, id: "secret" },
    expect.any(Function),
  );
});

it("drops a stale answer and never offers on same-document navigation", async () => {
  const { active, history, connect, run, answer, frame, postMessage } = setup();
  await connect();
  await active.fire(page);
  frame.url += "changed";
  await answer("activate");
  await history.fire(page);
  expect(run).toHaveBeenCalledOnce();
  expect(postMessage).toHaveBeenCalledOnce();
});

it("does no work for unavailable pages and detaches the listeners on disable", async () => {
  const { active, committed, connect, run, allowed, resume } = setup();
  await connect();
  allowed.mockResolvedValue(false);
  await active.fire(page);
  expect(run).not.toHaveBeenCalled();
  await saveResumeSettings(false, 20);
  await resume.refresh();
  expect(active.listeners.size).toBe(0);
  expect(committed.listeners.size).toBe(0);
  await saveResumeSettings(true, 20);
  await resume.refresh();
  expect(active.listeners.size).toBe(1);
});

it("excludes self-opened tabs until a different committed URL", async () => {
  const { frame, active, committed, connect, run, resume } = setup();
  await connect();
  expect(await resume.open({ windowId: 1, active: true, url: page.url })).toBe(
    true,
  );
  await committed.fire(page);
  await active.fire(page);
  expect(run).not.toHaveBeenCalled();
  frame.url += "changed";
  await committed.fire(frame);
  expect(run).toHaveBeenCalledOnce();
});

it("suppresses the record across navigation for ten minutes and ignores query changes", async () => {
  vi.useFakeTimers();
  const { frame, active, committed, connect, answer, run } = setup();
  await connect();
  await active.fire(page);
  await answer("later");
  frame.url = page.url.replace("q=1", "q=2");
  await committed.fire(frame);
  expect(run).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(600000);
  await active.fire(frame);
  expect(run).toHaveBeenCalledTimes(2);
});

it("lets the analyst undo a host suppression and validates minute bounds", async () => {
  const { active, answer, connect, run } = setup();
  await connect();
  await active.fire(page);
  await answer("mute");
  await active.fire(page);
  expect(run).toHaveBeenCalledOnce();
  expect((await readResumeSettings()).hosts).toEqual(["host.test"]);
  for (const minutes of [0, 1.5, 721])
    await expect(saveResumeSettings(true, minutes)).rejects.toThrow(RangeError);
  await saveResumeSettings(true, 720, "host.test");
  await active.fire(page);
  expect(run).toHaveBeenCalledTimes(2);
});
