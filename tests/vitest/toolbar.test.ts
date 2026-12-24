// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import { createToolbar } from "../../src/SOCStash.Browser.Firefox/scripts/activation/toolbar.js";
import type {
  FirefoxApi,
  Port,
  EntryView,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";

const scope = "https://fixture.test/*";
const pattern = "https://fixture.test:8443/*";
const frame = {
  documentId: "first",
  url: "https://fixture.test:8443/secret?case=Blue",
};

function setup() {
  const values: Record<string, unknown> = {};
  const getFrame = vi.fn().mockResolvedValue(frame);
  const contains = vi.fn().mockResolvedValue(false);
  const api = {
    storage: {
      session: {
        get: async () => values,
        set: async (data: Record<string, unknown>) =>
          Object.assign(values, data),
        remove: async (key: string) => delete values[key],
      },
    },
    webNavigation: { getFrame },
    permissions: { contains, getAll: async () => ({ origins: [scope] }) },
    i18n: { getMessage: () => "Active" },
  } as unknown as FirefoxApi;
  const request = vi
    .fn()
    .mockResolvedValue([{ pattern, status: "active" }] satisfies EntryView[]);
  const instruments = new Map<string, Set<Port>>();
  const port = { postMessage: vi.fn() } as unknown as Port;
  const start = () =>
    createToolbar(
      api,
      { request } as unknown as Parameters<typeof createToolbar>[1],
      instruments,
    );
  return {
    values,
    getFrame,
    contains,
    request,
    instruments,
    port,
    start,
    toolbar: start(),
  };
}

it("resumes only an exact toolbar grant after popup and event page teardown", async () => {
  const { toolbar, start, values, contains, request, port } = setup();
  await toolbar.begin(pattern, 7);
  expect(values).toEqual({
    toolbarConfirmations: [{ scope, pattern, tabId: 7, documentId: "first" }],
  });
  expect(request).not.toHaveBeenCalled();
  const resumed = start();
  contains.mockResolvedValue(true);
  await resumed.granted("https://*/*");
  await resumed.granted("https://other.test/*");
  expect(request).not.toHaveBeenCalled();
  await Promise.all([resumed.granted(scope), resumed.granted(scope)]);
  expect(request).toHaveBeenCalledExactlyOnceWith({
    type: "activation-save",
    pattern,
    granted: true,
  });
  expect(values).toEqual({});
  resumed.ready("other", port);
  expect(port.postMessage).not.toHaveBeenCalled();
  resumed.ready("first", port);
  resumed.ready("first", port);
  expect(port.postMessage).toHaveBeenCalledExactlyOnceWith({
    type: "page-feedback",
    text: "Active",
    outcome: "success",
  });
});

it("uses an already delivered grant and a previously connected checker", async () => {
  const { toolbar, instruments, contains, request, port } = setup();
  instruments.set("first", new Set([port]));
  contains.mockResolvedValue(true);
  await toolbar.granted(scope);
  await toolbar.begin(pattern, 7);
  expect(request).toHaveBeenCalledOnce();
  expect(port.postMessage).toHaveBeenCalledOnce();
});

it("handles an immediate reopen beating the grant event and a port disconnect", async () => {
  const { toolbar, instruments, contains, request, port } = setup();
  const closed = {
    postMessage: () => {
      throw new Error("closed");
    },
  } as unknown as Port;
  instruments.set("first", new Set([closed, port]));
  await toolbar.begin(pattern, 7);
  contains.mockResolvedValue(true);
  await toolbar.inspect(pattern, 7);
  await toolbar.granted(scope);
  expect(request.mock.calls).toEqual([
    [{ type: "activation-save", pattern, granted: true }],
    [{ type: "activation-list" }],
  ]);
  expect(port.postMessage).toHaveBeenCalledOnce();
});

it("keeps denied sites inactive and cancels intent on reopen", async () => {
  const { toolbar, contains, request } = setup();
  request.mockResolvedValue([]);
  await toolbar.begin(pattern, 7);
  await expect(toolbar.inspect(pattern, 7)).resolves.toEqual([
    { pattern, status: "denied" },
  ]);
  contains.mockResolvedValue(true);
  await toolbar.granted(scope);
  expect(request).toHaveBeenCalledExactlyOnceWith({ type: "activation-list" });
});

it("discards grants after document changes, navigation or loss of access", async () => {
  const { toolbar, getFrame, contains, request } = setup();
  await toolbar.begin(pattern, 7);
  await toolbar.granted(scope);
  await toolbar.begin(pattern, 7);
  await toolbar.navigation(7);
  await toolbar.granted(scope);
  await toolbar.begin(pattern, 7);
  getFrame.mockResolvedValue({ ...frame, documentId: "second" });
  contains.mockResolvedValue(true);
  await toolbar.granted(scope);
  await toolbar.begin("https://other.test/*", 7);
  expect(request).not.toHaveBeenCalled();
});

it("does not widen a narrower sidebar request or undo removal", async () => {
  const { toolbar, contains, request } = setup();
  const narrow = {
    type: "activation-begin" as const,
    pattern: "https://fixture.test/path",
    token: "sidebar",
  };
  await toolbar.begin(pattern, 7);
  await toolbar.request(narrow);
  await toolbar.granted(scope);
  await toolbar.begin(pattern, 7);
  await toolbar.request({ type: "activation-remove", pattern });
  contains.mockResolvedValue(true);
  await toolbar.granted(scope);
  expect(request.mock.calls).toEqual([
    [narrow],
    [{ type: "activation-remove", pattern }],
  ]);
});

it("never displays success for a failed registration", async () => {
  const { toolbar, contains, request, port } = setup();
  contains.mockResolvedValue(true);
  request.mockResolvedValue([{ pattern, status: "failed" }]);
  await toolbar.begin(pattern, 7);
  toolbar.ready("first", port);
  expect(port.postMessage).not.toHaveBeenCalled();
});
