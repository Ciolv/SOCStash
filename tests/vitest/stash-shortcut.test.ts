// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, it, vi } from "vitest";
import type {
  FirefoxApi,
  Port,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
import {
  createStashShortcut,
  shortcutName,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/shortcut.js";

const tab = { id: 12, windowId: 4, url: "https://fixture.test/page" };
const frame = { documentId: "original", url: tab.url };

function setup() {
  const values: Record<string, unknown> = {};
  const labels: Record<string, string> = {
    stashLabel: "Stash {0}",
    stashCreated: "Created {0}",
    stashUrlReused: "{0} is already active",
    stashUrlNotRecorded: "No URL recorded",
    stashFailed: "Could not create",
    editFinishFirst: "Finish the edit",
  };
  const api = {
    sidebarAction: { open: vi.fn().mockResolvedValue(undefined) },
    tabs: { query: vi.fn().mockResolvedValue([tab]) },
    webNavigation: { getFrame: vi.fn().mockResolvedValue(frame) },
    runtime: { sendMessage: vi.fn().mockResolvedValue(undefined) },
    i18n: { getMessage: (key: string) => labels[key] ?? key },
    commands: {
      getAll: vi
        .fn()
        .mockResolvedValue([{ name: shortcutName, shortcut: "Alt+Shift+N" }]),
    },
    storage: {
      local: {
        get: vi.fn(async () => ({ ...values })),
        set: vi.fn(async (changes) => {
          Object.assign(values, changes);
        }),
      },
    },
  };
  const coordinator = {
    hasCaptureGrant: vi.fn().mockResolvedValue(true),
    request: vi.fn().mockResolvedValue([]),
    capture: vi.fn(async (_sender, apply) => apply()),
  };
  const retention = {
    run: vi.fn(async (_command, authorize: () => Promise<boolean>) => {
      if (!(await authorize())) throw new Error("Not authorized");
      return {
        stashNumber: 7,
        stashName: null as string | null,
        status: "Created",
      };
    }),
  };
  const feedback = vi.fn();
  const shortcut = createStashShortcut(
    api as unknown as FirefoxApi,
    coordinator as unknown as Parameters<typeof createStashShortcut>[1],
    retention as unknown as Parameters<typeof createStashShortcut>[2],
    feedback,
  );
  return { api, coordinator, retention, feedback, shortcut };
}

function editor(shortcut: ReturnType<typeof createStashShortcut>) {
  let receive: Parameters<Port["onMessage"]["addListener"]>[0] = () =>
    undefined;
  let disconnect = () => {};
  const postMessage = vi.fn();
  shortcut.connectEditor({
    name: "editor",
    disconnect: () => disconnect(),
    postMessage,
    onMessage: {
      addListener: (listener) => {
        receive = listener;
      },
    },
    onDisconnect: {
      addListener: (listener) => {
        disconnect = listener;
      },
    },
  });
  receive({ type: "shortcut-editor-state", editing: true });
  return { postMessage, receive, disconnect: () => disconnect() };
}

it("opens synchronously on the first invocation, then creates once and reports the committed label", async () => {
  const { api, retention, feedback, shortcut } = setup();
  const result = shortcut.invoke(shortcutName, tab);
  expect(api.sidebarAction.open).toHaveBeenCalledOnce();
  expect(api.webNavigation.getFrame).not.toHaveBeenCalled();
  await result;
  expect(retention.run).toHaveBeenCalledExactlyOnceWith(
    { type: "stash-create", creationUrl: tab.url },
    expect.any(Function),
  );
  expect(feedback).toHaveBeenCalledExactlyOnceWith(
    "original",
    "Created Stash 7",
    "success",
  );
});

it("offers the inactive site in the invoking window without writing or creating on receipt of the offer", async () => {
  const { api, coordinator, retention, feedback, shortcut } = setup();
  coordinator.hasCaptureGrant.mockResolvedValue(false);
  await shortcut.invoke(shortcutName, tab);
  expect(shortcut.readOffer(9)).toBeNull();
  expect(shortcut.readOffer(4)).toMatchObject({
    pattern: "https://fixture.test/*",
    restore: false,
  });
  expect(api.webNavigation.getFrame).toHaveBeenCalledWith({
    tabId: 12,
    frameId: 0,
  });
  expect(retention.run).not.toHaveBeenCalled();
  expect(feedback).not.toHaveBeenCalled();

  shortcut.navigation(12);
  expect(shortcut.readOffer(4)).toBeNull();
  coordinator.request.mockResolvedValue([
    { pattern: "https://fixture.test/*", status: "revoked" },
  ]);
  await shortcut.invoke(shortcutName, tab);
  expect(shortcut.readOffer(4)).toMatchObject({ restore: true });
  shortcut.switched(4, 13);
  expect(shortcut.readOffer(4)).toBeNull();
});

it("opens on a browser page but does not offer a host or write to the stash store", async () => {
  const { api, retention, shortcut } = setup();
  const internal = { ...tab, url: "about:config" };
  api.tabs.query.mockResolvedValue([internal]);
  api.webNavigation.getFrame.mockResolvedValue({ ...frame, url: internal.url });
  await shortcut.invoke(shortcutName, internal);
  expect(api.sidebarAction.open).toHaveBeenCalledOnce();
  expect(shortcut.readOffer(tab.windowId)).toEqual({ id: expect.any(String) });
  expect(retention.run).not.toHaveBeenCalled();
});

it.each(["navigation", "revocation"])(
  "does not commit or notify after %s",
  async (change) => {
    const { api, coordinator, retention, feedback, shortcut } = setup();
    const write = vi.fn();
    retention.run.mockImplementation(async (_command, authorize) => {
      if (change === "navigation")
        api.webNavigation.getFrame.mockResolvedValue({
          ...frame,
          documentId: "replacement",
        });
      else coordinator.hasCaptureGrant.mockResolvedValue(false);
      if (await authorize()) write();
      throw new Error("Authorization lost");
    });
    await shortcut.invoke(shortcutName, tab);
    expect(write).not.toHaveBeenCalled();
    expect(feedback).not.toHaveBeenCalled();
  },
);

it("does not claim success or retry on a transaction failure", async () => {
  const { retention, feedback, shortcut } = setup();
  retention.run.mockRejectedValue(new Error("Aborted"));
  await shortcut.invoke(shortcutName, tab);
  expect(retention.run).toHaveBeenCalledOnce();
  expect(feedback).toHaveBeenCalledExactlyOnceWith(
    "original",
    "Could not create",
    "error",
  );
});

it.each(["saved", "unresolved", "disconnected"])(
  "coordinates an editor that is %s",
  async (outcome) => {
    const { retention, feedback, shortcut } = setup();
    const view = editor(shortcut);
    const result = shortcut.invoke(shortcutName, tab);
    await vi.waitFor(() => expect(view.postMessage).toHaveBeenCalledOnce());
    expect(retention.run).not.toHaveBeenCalled();
    const { requestId } = view.postMessage.mock.calls[0][0];
    if (outcome === "disconnected") view.disconnect();
    else {
      view.receive({
        type: "shortcut-editor-result",
        requestId: "old",
        resolved: true,
      });
      view.receive({
        type: "shortcut-editor-result",
        requestId,
        resolved: outcome === "saved",
      });
    }
    await result;
    expect(retention.run).toHaveBeenCalledTimes(outcome === "saved" ? 1 : 0);
    expect(feedback).toHaveBeenCalledExactlyOnceWith(
      "original",
      outcome === "saved" ? "Created Stash 7" : "Finish the edit",
      outcome === "saved" ? "success" : "notice",
    );
  },
);

it("reports an unavailable binding once until it becomes available again", async () => {
  const { api, shortcut } = setup();
  api.commands.getAll.mockResolvedValue([{ name: shortcutName, shortcut: "" }]);
  expect(await shortcut.checkRegistration(false)).toBe(false);
  expect(
    await Promise.all([
      shortcut.checkRegistration(true),
      shortcut.checkRegistration(true),
    ]),
  ).toEqual([true, false]);
  api.commands.getAll.mockResolvedValue([
    { name: shortcutName, shortcut: "Alt+Shift+N" },
  ]);
  expect(await shortcut.checkRegistration(false)).toBe(false);
  api.commands.getAll.mockResolvedValue([]);
  expect(await shortcut.checkRegistration(true)).toBe(true);
});

it("announces the committed owner's name on reuse and handles unreadable tab metadata", async () => {
  const reused = setup();
  reused.retention.run.mockResolvedValueOnce({
    status: "Reused",
    stashName: "Case A",
    stashNumber: 7,
  });
  await reused.shortcut.invoke(shortcutName, tab);
  expect(reused.feedback).toHaveBeenCalledExactlyOnceWith(
    "original",
    "Case A is already active",
    "success",
  );

  const unreadable = setup();
  unreadable.api.tabs.query.mockResolvedValueOnce([
    { id: tab.id, windowId: tab.windowId },
  ]);
  await unreadable.shortcut.invoke(shortcutName, tab);
  expect(unreadable.retention.run).toHaveBeenCalledExactlyOnceWith(
    { type: "stash-create", creationUrl: undefined },
    expect.any(Function),
  );
  expect(unreadable.feedback).toHaveBeenCalledExactlyOnceWith(
    "original",
    "Created Stash 7 No URL recorded",
    "notice",
  );
});

it("preserves literal replacement tokens in the reused stash name", async () => {
  const { shortcut, feedback, retention } = setup();
  const stashName = "Record $& $$";
  retention.run.mockResolvedValueOnce({
    status: "Reused",
    stashName,
    stashNumber: 7,
  });
  await shortcut.invoke(shortcutName, tab);
  expect(feedback).toHaveBeenCalledExactlyOnceWith(
    "original",
    `${stashName} is already active`,
    "success",
  );
});

it("does not commit when tab metadata changes ahead of the navigation frame", async () => {
  const { api, shortcut, retention } = setup();
  api.tabs.query
    .mockResolvedValueOnce([tab])
    .mockResolvedValue([{ ...tab, url: tab.url + "#next" }]);
  await shortcut.invoke(shortcutName, tab);
  expect(retention.run).not.toHaveBeenCalled();
  expect(shortcut.readOffer(tab.windowId)).toBeNull();
});

it("supplies the case tab title to creation and confirms the committed name", async () => {
  const { api, retention, feedback, shortcut } = setup();
  const url =
    "https://fixture.test/app/security/cases/11111111-2222-4333-a444-555555555555";
  const title = "Host - Cases - Security - Kibana";
  const active = { ...tab, url, title };
  api.tabs.query.mockResolvedValue([active]);
  api.webNavigation.getFrame.mockResolvedValue({ ...frame, url });
  retention.run.mockImplementationOnce(async (_command, authorize) => {
    expect(await authorize()).toBe(true);
    return { status: "Created", stashName: "Host", stashNumber: 7 };
  });
  await shortcut.invoke(shortcutName, active);
  expect(retention.run).toHaveBeenCalledWith(
    { type: "stash-create", creationUrl: url, tabTitle: title },
    expect.any(Function),
  );
  expect(feedback).toHaveBeenCalledWith("original", "Created Host", "success");
});

it("discards a stale case title when an editor delayed the shortcut", async () => {
  const { api, retention, shortcut } = setup();
  const url =
    "https://fixture.test/app/security/cases/11111111-2222-4333-a444-555555555555";
  const active = { ...tab, url, title: "Old - Cases - Security - Kibana" };
  api.tabs.query.mockResolvedValue([active]);
  api.webNavigation.getFrame.mockResolvedValue({ ...frame, url });
  const view = editor(shortcut);
  const result = shortcut.invoke(shortcutName, active);
  await vi.waitFor(() => expect(view.postMessage).toHaveBeenCalledOnce());
  api.tabs.query.mockResolvedValue([
    { ...active, title: "New - Cases - Security - Kibana" },
  ]);
  view.receive({
    type: "shortcut-editor-result",
    requestId: view.postMessage.mock.calls[0][0].requestId,
    resolved: true,
  });
  await result;
  expect(retention.run).toHaveBeenCalledWith(
    { type: "stash-create", creationUrl: url, tabTitle: undefined },
    expect.any(Function),
  );
});
