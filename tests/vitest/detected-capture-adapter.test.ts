// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  capture: vi.fn(),
}));
vi.mock("../../src/SOCStash.Firefox/scripts/stashes/store.js", () => ({
  dispatch: mocks.dispatch,
}));
vi.mock("../../src/SOCStash.Firefox/scripts/activation/coordinator.js", () => ({
  instrumentationPort: "instrumentation",
  createCoordinator: () => ({
    capture: mocks.capture,
    request: vi.fn(),
    connect: vi.fn(),
  }),
}));

afterEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function handler() {
  let listener: (
    message: unknown,
    sender: unknown,
  ) => Promise<unknown> | undefined = () => undefined;
  const event = { addListener: vi.fn() };
  vi.stubGlobal("browser", {
    runtime: {
      onMessage: {
        addListener: (value: typeof listener) => {
          listener = value;
        },
      },
      onConnect: event,
      onStartup: event,
      onInstalled: event,
      getURL: (path: string) => `moz-extension://fixture${path}`,
      sendMessage: vi.fn().mockResolvedValue(undefined),
    },
    permissions: { onAdded: event, onRemoved: event },
    storage: { onChanged: event },
  });
  await import("../../src/SOCStash.Firefox/scripts/activation/background.js");
  return listener;
}

const request = {
  type: "stash-append-detected",
  detectedDraft: {
    key: "Source IP",
    value: "1",
    sourceUrl: "spoofed",
    pageTitle: "Fixture",
  },
};

it("uses the verified sender URL and the authorization callback at dispatch", async () => {
  const listener = await handler();
  const authorize = vi.fn().mockResolvedValue(true);
  mocks.capture.mockImplementation((_sender, action) => action(authorize));
  mocks.dispatch.mockResolvedValue({
    changed: true,
    status: "Saved",
    stashNumber: 1,
  });
  await listener(request, { url: "https://example.test/" });
  expect(mocks.dispatch).toHaveBeenCalledOnce();
  expect(mocks.dispatch.mock.calls[0][0].detectedDraft.sourceUrl).toBe(
    "https://example.test/",
  );
  expect(mocks.dispatch.mock.calls[0][1]).toBe(authorize);
});

it("does not write when authorization is absent or retry an interrupted write", async () => {
  const listener = await handler();
  mocks.capture.mockImplementation((_sender, action) =>
    action(() => Promise.resolve(false)),
  );
  await expect(
    listener(request, { url: "https://example.test/" }),
  ).rejects.toThrow("not authorized");
  expect(mocks.dispatch).not.toHaveBeenCalled();
  mocks.capture.mockImplementation((_sender, action) =>
    action(() => Promise.resolve(true)),
  );
  mocks.dispatch.mockRejectedValue(new Error("interrupted"));
  await expect(
    listener(request, { url: "https://example.test/" }),
  ).rejects.toThrow("interrupted");
  expect(mocks.dispatch).toHaveBeenCalledOnce();
});
