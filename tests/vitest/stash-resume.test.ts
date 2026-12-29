// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { createOperationQueue } from "../../src/SOCStash.Browser.Firefox/scripts/operation-queue.js";
import { afterEach, expect, it, vi } from "vitest";
import type {
  FirefoxApi,
  NavigationEvent,
  Port,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import {
  observeResume,
  readResumeSettings,
  saveResumeSettings,
  type ResumeMessage,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/resume.js";

const page = {
  documentId: "doc",
  tabId: 8,
  windowId: 1,
  frameId: 0,
  url: "https://host.test/record?q=1#A",
};
function signal<T>(settle?: () => Promise<void>) {
  const listeners = new Set<(event: T) => unknown>();
  return {
    addListener: (listener: (event: T) => unknown) => listeners.add(listener),
    removeListener: (listener: (event: T) => unknown) =>
      listeners.delete(listener),
    fire: async (event: T) => {
      for (const listener of listeners) listener(event);
      await settle?.();
    },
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
  const tab: { active: boolean; windowId: number; url?: string } = {
    active: true,
    windowId: 1,
  };
  const queue = createOperationQueue();
  const settle = () => queue(async () => {});
  const active = signal<typeof page>(settle);
  const committed = signal<typeof page>(settle);
  const history = signal<NavigationEvent>(settle);
  const api = {
    storage: { local: storage, session: storage },
    tabs: {
      get: async () => ({ url: frame.url, ...tab }),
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
    offer: {
      id: "secret",
      number: 3,
      count: 4,
      activity: "now",
      key: "record",
    },
  });
  const postMessage = vi.fn();
  const receive = signal<ResumeMessage>();
  const port = {
    name: "stash-resume:1",
    sender: { url: "moz-extension://test/index.html" },
    postMessage,
    onMessage: receive,
    onDisconnect: signal<void>(),
  } as unknown as Port;
  const resume = observeResume(
    api as unknown as FirefoxApi,
    allowed,
    {
      run,
    } as unknown as Parameters<typeof observeResume>[2],
    queue,
  );
  const connect = () => {
    resume.connect(port, 1);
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
    tab,
    port,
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

it("waits for the sidebar and sends only the display fields once", async () => {
  const { committed, connect, postMessage, active, run, answer } = setup();
  await committed.fire(page);
  expect(run).toHaveBeenCalledOnce();
  await connect();
  expect(run).toHaveBeenCalledTimes(2);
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
  const { frame, active, committed, history, connect, run, resume } = setup();
  await connect();
  expect(await resume.open({ windowId: 1, active: true, url: page.url })).toBe(
    true,
  );
  await committed.fire(page);
  await active.fire(page);
  frame.documentId = "reload";
  await committed.fire(frame);
  frame.url += "changed";
  await history.fire(frame);
  await active.fire(frame);
  expect(run).not.toHaveBeenCalled();
  frame.documentId = "different-page";
  await committed.fire(frame);
  expect(run).toHaveBeenCalledOnce();
});

it("suppresses the record across navigation for ten minutes and ignores query changes", async () => {
  vi.useFakeTimers();
  const { frame, active, committed, connect, answer, postMessage } = setup();
  await connect();
  await active.fire(page);
  await answer("later");
  frame.url = page.url.replace("q=1", "q=2");
  await committed.fire(frame);
  expect(postMessage).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(600000);
  await active.fire(frame);
  expect(postMessage).toHaveBeenCalledTimes(2);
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

it("keeps background commits and other windows out of the sidebar", async () => {
  const { committed, connect, tab, postMessage, active, answer, run } = setup();
  await connect();
  tab.active = false;
  await committed.fire(page);
  tab.active = true;
  tab.windowId = 2;
  await committed.fire(page);
  expect(postMessage).not.toHaveBeenCalled();
  tab.windowId = 1;
  await active.fire(page);
  expect(postMessage).toHaveBeenCalledOnce();
  tab.active = false;
  await answer("activate");
  expect(run).toHaveBeenCalledOnce();
});

it("withdraws the banner when another tab becomes active and ignores its token", async () => {
  const { active, connect, postMessage, answer, run, tab } = setup();
  await connect();
  await active.fire(page);
  tab.active = false;
  await active.fire({ ...page, tabId: 9 });
  expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
  await answer("activate");
  expect(run).toHaveBeenCalledOnce();
});

it("expires pending events and visible offers without a reply", async () => {
  vi.useFakeTimers();
  const { active, connect, postMessage, answer, run } = setup();
  await active.fire(page);
  vi.advanceTimersByTime(15001);
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
  await active.fire(page);
  vi.advanceTimersByTime(15001);
  expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
  await answer("activate");
  expect(run).toHaveBeenCalledTimes(2);
});

it("rejects a reply from a disconnected sidebar", async () => {
  const { active, connect, answer, run, port } = setup();
  await connect();
  await active.fire(page);
  await (port.onDisconnect as ReturnType<typeof signal<void>>).fire();
  await answer("activate");
  expect(run).toHaveBeenCalledOnce();
});

it("uses the committed frame while the tab URL still reflects the previous page", async () => {
  const { committed, tab, connect, postMessage, answer, run } = setup();
  await connect();
  tab.url = "https://previous.test/";
  await committed.fire(page);
  expect(postMessage).toHaveBeenCalledOnce();
  await answer("activate");
  expect(run).toHaveBeenCalledTimes(2);
});

it("withdraws a visible banner if access is revoked", async () => {
  const { active, connect, postMessage, allowed, resume } = setup();
  await connect();
  await active.fire(page);
  allowed.mockResolvedValue(false);
  await resume.refresh();
  expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
});

it("does not offer a stash first eligible after the event", async () => {
  const { active, run, connect, postMessage } = setup();
  run.mockResolvedValueOnce({});
  await active.fire(page);
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
  await active.fire(page);
  expect(postMessage).toHaveBeenCalledOnce();
});

it("does not substitute a different investigation on connection", async () => {
  const { committed, run, connect, postMessage } = setup();
  await committed.fire(page);
  run.mockResolvedValue({ offer: { id: "replacement", name: "Other" } });
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("does not revive a pending offer after a temporary loss of access", async () => {
  const { active, allowed, resume, connect, postMessage } = setup();
  await active.fire(page);
  allowed.mockResolvedValue(false);
  await resume.refresh();
  allowed.mockResolvedValue(true);
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("drops a pending event when its tab moves to a different window", async () => {
  const { active, tab, resume, connect, postMessage, port } = setup();
  await active.fire(page);
  tab.windowId = 2;
  resume.connect(port, 2);
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("counts processing time against the pending deadline", async () => {
  vi.useFakeTimers();
  const { active, allowed, connect, postMessage } = setup();
  allowed.mockImplementationOnce(async () => {
    vi.advanceTimersByTime(14000);
    return true;
  });
  await active.fire(page);
  vi.advanceTimersByTime(1001);
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("forgets pending events when another window mutes the host", async () => {
  const { active, values, resume, connect, postMessage } = setup();
  await active.fire(page);
  values.resumeSettings = { hosts: ["host.test"] };
  await resume.refresh();
  await saveResumeSettings(true, 10, "host.test");
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("checks the deadline again when the second lookup finishes", async () => {
  vi.useFakeTimers();
  const { active, run, connect, postMessage } = setup();
  await active.fire(page);
  run.mockImplementationOnce(async () => {
    vi.advanceTimersByTime(15000);
    return { offer: { id: "secret", name: "Original" } };
  });
  await connect();
  expect(postMessage).not.toHaveBeenCalled();
});

it("uses Core record keys privately to postpone one alert without suppressing another", async () => {
  const { active, frame, run, connect, answer, postMessage } = setup();
  const url = "https://host.test/app/security/alerts?flyoutV2=";
  const preview = (key: string) => ({
    offer: { id: "same-owner", key, number: 1, count: 2, activity: "now" },
  });
  await connect();
  frame.url = url + "first";
  run.mockResolvedValue(preview("private-first"));
  await active.fire(frame);
  await answer("later");
  frame.url += "&filter=low";
  await active.fire(frame);
  expect(postMessage).toHaveBeenCalledOnce();
  frame.url = url + "second";
  run.mockResolvedValue(preview("private-second"));
  await active.fire(frame);
  expect(postMessage).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(postMessage.mock.calls)).not.toMatch(
    /private|flyoutV2/,
  );
});

it.each([true, false])(
  "withdraws a changed alert without offering on history updates (connected %s)",
  async (connected) => {
    const { active, frame, history, run, connect, answer, postMessage } =
      setup();
    frame.url = "https://host.test/app/security/alerts?flyoutV2=first";
    if (connected) await connect();
    await active.fire(frame);
    frame.url = frame.url.replace("first", "second");
    await history.fire(frame);
    if (connected) {
      expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
      await answer("activate");
    } else {
      await connect();
      expect(postMessage).not.toHaveBeenCalled();
    }
    expect(run).toHaveBeenCalledOnce();
  },
);

it.each([true, false])(
  "keeps a fresh tab activation when a history notification repeats its URL (connected %s)",
  async (connected) => {
    vi.useFakeTimers();
    const { active, frame, history, run, connect, postMessage } = setup();
    frame.url =
      "https://host.test/app/security/cases/11111111-2222-4333-a444-555555555555/?tabId=attachments";
    if (connected) await connect();
    await history.fire(frame);
    expect(run).not.toHaveBeenCalled();
    await active.fire(frame);
    vi.advanceTimersByTime(10000);
    await history.fire({ ...frame });
    if (!connected) await connect();
    expect(postMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: "resume-banner" }),
    );
    expect(run).toHaveBeenCalledTimes(connected ? 1 : 2);
    expect(postMessage).toHaveBeenCalledOnce();
    if (connected) {
      vi.advanceTimersByTime(5001);
      expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
    }
  },
);

it.each(["replacement", undefined])(
  "withdraws on a same-URL history event without the original document ID (%s)",
  async (documentId) => {
    const { active, history, run, connect, answer, postMessage } = setup();
    await connect();
    await active.fire(page);
    await history.fire({ ...page, documentId });
    expect(postMessage).toHaveBeenLastCalledWith({ type: "resume-hide" });
    await answer("activate");
    expect(run).toHaveBeenCalledOnce();
  },
);
