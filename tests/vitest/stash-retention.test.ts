// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { createStashRetention } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/retention.js";

const key = "stashIdleMinutes";

function setup() {
  const values: Record<string, unknown> = {};
  const storage = {
    get: vi.fn(async () => ({ ...values })),
    set: vi.fn(async (changes) => Object.assign(values, changes)),
  };
  const apply = vi.fn().mockResolvedValue({ changed: false });
  const notify = vi.fn();
  const retention = createStashRetention(storage, apply, notify);
  return { values, storage, apply, notify, retention };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("orders a setting save before later reads and admits both whole-minute bounds", async () => {
  const { storage, apply, notify, retention } = setup();
  const previous = Promise.withResolvers<{ changed: boolean }>();
  apply.mockReturnValueOnce(previous.promise);
  const first = retention.run({ type: "stash-read" });
  const saved = retention.save(1);
  const second = retention.run({ type: "stash-read" });
  await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce());
  expect(storage.set).not.toHaveBeenCalled();
  previous.resolve({ changed: false });
  await Promise.all([first, saved, second]);
  expect(apply.mock.calls).toEqual([
    [{ type: "stash-read" }, undefined, undefined],
    [{ type: "stash-sweep" }, undefined, 1],
    [{ type: "stash-read" }, undefined, 1],
  ]);
  await retention.save(1440);
  expect(storage.set).toHaveBeenLastCalledWith({ [key]: 1440 });
  expect(notify).toHaveBeenCalledTimes(2);
});

it.each([0, 1441, 1.5, "1", null])(
  "rejects an invalid setting (%s)",
  async (value) => {
    const { values, apply, storage, retention } = setup();
    values[key] = value;
    await expect(retention.save(value as number)).rejects.toThrow();
    expect(storage.set).not.toHaveBeenCalled();
    await retention.run({ type: "stash-read" });
    expect(apply).toHaveBeenCalledWith(
      { type: "stash-read" },
      undefined,
      undefined,
    );
  },
);

it("does not expire stashes on storage failure and retries with the saved policy after sweep failure", async () => {
  const { storage, apply, notify, retention } = setup();
  storage.get.mockRejectedValueOnce(new Error("storage unavailable"));
  await expect(retention.run({ type: "stash-read" })).rejects.toThrow(
    "unavailable",
  );
  expect(apply).not.toHaveBeenCalled();

  apply.mockRejectedValueOnce(new Error("transaction aborted"));
  await expect(retention.save(45)).rejects.toThrow("aborted");
  expect(notify).toHaveBeenCalledOnce();
  await retention.run({ type: "stash-read" });
  expect(apply).toHaveBeenLastCalledWith({ type: "stash-read" }, undefined, 45);
});

it("keeps settings and stash state private during popup interactions", async () => {
  vi.resetModules();
  const { storage } = setup();
  const settings = vi.fn().mockResolvedValue({ state: { private: true } });
  const sweep = vi.fn().mockResolvedValue({ state: { private: true } });
  const activation = vi.fn().mockResolvedValue(["activation"]);
  vi.doMock(
    "../../src/SOCStash.Browser.Firefox/scripts/stashes/retention.js",
    () => ({
      createStashRetention: () => ({ run: sweep, save: settings }),
    }),
  );
  vi.doMock(
    "../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator.js",
    () => ({
      createCoordinator: () => ({ request: activation }),
    }),
  );
  const signal = { addListener: vi.fn() };
  const messages = { addListener: vi.fn() };
  vi.stubGlobal("browser", {
    storage: { local: storage, session: {}, onChanged: signal },
    permissions: { onAdded: signal, onRemoved: signal },
    commands: { onCommand: signal, onChanged: signal },
    tabs: { onActivated: signal, onRemoved: signal },
    webNavigation: { onBeforeNavigate: signal },
    runtime: {
      getURL: (path: string) =>
        `moz-extension://fixture/${path.replace(/^\//u, "")}`,
      onMessage: messages,
      onConnect: signal,
      onInstalled: signal,
      onStartup: signal,
    },
  });
  await import("../../src/SOCStash.Browser.Firefox/scripts/activation/background.js");
  const receive = messages.addListener.mock.calls[0][0];
  const change = { type: "stash-retention", minutes: 45 };
  const site = { url: "https://example.test/" };
  expect(receive(change, site)).toBeUndefined();
  expect(receive({ type: "stash-read" }, site)).toBeUndefined();
  expect(settings).not.toHaveBeenCalled();

  const maintenance = { type: "stash-sweep" };
  expect(receive(maintenance, site)).toBeUndefined();
  expect(sweep).not.toHaveBeenCalled();
  const popup = { url: "moz-extension://fixture/popup.html" };
  const organize = { type: "stash-section", section: { action: "clear-all" } };
  expect(receive(organize, site)).toBeUndefined();
  expect(receive(organize, popup)).toBeUndefined();
  expect(await receive(maintenance, popup)).toBeUndefined();
  expect(sweep).toHaveBeenCalledExactlyOnceWith(maintenance);
  expect(activation).not.toHaveBeenCalled();
  sweep.mockClear();

  await receive(change, { url: "moz-extension://fixture/index.html" });
  expect(settings).toHaveBeenCalledExactlyOnceWith(45);
  const result = await receive(
    { type: "activation-list" },
    { url: "moz-extension://fixture/popup.html" },
  );
  expect(result).toEqual(["activation"]);
  expect(sweep).toHaveBeenCalledExactlyOnceWith({ type: "stash-sweep" });
  vi.doUnmock(
    "../../src/SOCStash.Browser.Firefox/scripts/stashes/retention.js",
  );
  vi.doUnmock(
    "../../src/SOCStash.Browser.Firefox/scripts/activation/coordinator.js",
  );
});
