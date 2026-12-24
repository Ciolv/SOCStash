// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Port } from "../../src/SOCStash.Browser.Firefox/scripts/activation/firefox.js";
beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function fixture() {
  const sidebar =
    await import("../../src/SOCStash.Browser.Firefox/scripts/stashes/sidebar.js");
  document.body.innerHTML = `
    <textarea class="rename-stash-input"></textarea>
    <button data-edit-interruption>New stash</button>
    <span data-edit-label>Stash 1</span>
    <button>Outside</button>`;
  const editor = document.querySelector("textarea")!;
  const subscriber = {
    invokeMethodAsync: vi.fn().mockResolvedValue(undefined),
  };
  let reply: Parameters<Port["onMessage"]["addListener"]>[0] = () => {};
  let disconnected = () => {};
  const port = {
    disconnect: vi.fn(() => disconnected()),
    postMessage: vi.fn(),
    onMessage: {
      addListener(listener: typeof reply) {
        reply = listener;
      },
    },
    onDisconnect: {
      addListener(listener: typeof disconnected) {
        disconnected = listener;
      },
    },
  };
  const getCurrent = vi
    .fn<() => Promise<{ id?: number }>>()
    .mockResolvedValue({ id: 7 });
  const sendMessage = vi.fn().mockResolvedValue(undefined);
  const connect = vi.fn().mockReturnValue(port);
  vi.stubGlobal("browser", {
    windows: { getCurrent },
    runtime: {
      connect,
      sendMessage,
      onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
    },
  });
  const begin = () =>
    sidebar.prepareRename(subscriber, "stash", "original", "original");
  const replyWith = (status: string) =>
    reply({ type: "rename-result", status });
  return {
    sidebar,
    editor,
    subscriber,
    port,
    getCurrent,
    sendMessage,
    connect,
    begin,
    replyWith,
  };
}

it("streams input for native close but waits for a successful explicit commit to disconnect", async () => {
  const { sidebar, editor, port, connect, begin, replyWith } = await fixture();
  await begin();
  expect(document.activeElement).toBe(editor);
  expect(connect).toHaveBeenCalledExactlyOnceWith({ name: "stash-rename" });
  expect(port.postMessage).toHaveBeenCalledWith({
    type: "begin-rename",
    windowId: 7,
    id: "stash",
    expectedName: "original",
    name: "original",
  });
  editor.value = "draft";
  editor.dispatchEvent(new Event("input"));
  expect(port.postMessage).toHaveBeenLastCalledWith({
    type: "rename-input",
    name: "draft",
  });

  const conflict = sidebar.saveRename("draft");
  await expect(sidebar.saveRename("parallel")).rejects.toThrow("unavailable");
  replyWith("Conflict");
  await expect(conflict).resolves.toBe("Conflict");
  expect(port.disconnect).not.toHaveBeenCalled();

  editor.value = "latest";
  const saved = sidebar.saveRename("stale bridge value");
  expect(port.postMessage).toHaveBeenLastCalledWith({
    type: "save-rename",
    name: "latest",
  });
  replyWith("Saved");
  await expect(saved).resolves.toBe("Saved");
  expect(port.disconnect).toHaveBeenCalledOnce();
  await expect(sidebar.saveRename("closed")).rejects.toThrow("unavailable");
});

it("keeps the editor connected until the background acknowledges Escape", async () => {
  const { sidebar, begin, port, replyWith } = await fixture();
  await begin();
  const canceled = sidebar.cancelRename();
  expect(port.postMessage).toHaveBeenLastCalledWith({ type: "cancel-rename" });
  expect(port.disconnect).not.toHaveBeenCalled();
  replyWith("Canceled");
  await canceled;
  expect(port.disconnect).toHaveBeenCalledOnce();
  await sidebar.cancelRename();
  expect(port.disconnect).toHaveBeenCalledOnce();
});

it("reports transport failures without leaving an in-flight request stuck", async () => {
  const { sidebar, begin, editor, port, replyWith } = await fixture();
  await begin();
  port.postMessage.mockImplementationOnce(() => {
    throw new Error("transport failed");
  });
  await expect(sidebar.saveRename("first")).rejects.toThrow("transport failed");
  const retry = sidebar.saveRename("second");
  replyWith("InvalidName");
  await expect(retry).resolves.toBe("InvalidName");
  const disconnected = sidebar.saveRename("third");
  port.disconnect();
  await expect(disconnected).rejects.toThrow("connection closed");
  port.postMessage.mockClear();
  editor.dispatchEvent(new Event("input"));
  expect(port.postMessage).not.toHaveBeenCalled();
});

it("lets pointer actions resolve a rename before blur and handles ordinary focus loss", async () => {
  const { sidebar, editor, subscriber, begin } = await fixture();
  sidebar.observe(subscriber);
  try {
    await begin();
    const [create, outside] = document.querySelectorAll("button");
    const label = document.querySelector("span")!;
    expect(
      label.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, cancelable: true }),
      ),
    ).toBe(false);
    expect(
      editor.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", cancelable: true }),
      ),
    ).toBe(false);
    expect(
      editor.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          isComposing: true,
          cancelable: true,
        }),
      ),
    ).toBe(true);

    create.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    create.focus();
    expect(subscriber.invokeMethodAsync).not.toHaveBeenCalled();
    create.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    editor.focus();
    outside.focus();
    expect(subscriber.invokeMethodAsync).toHaveBeenCalledExactlyOnceWith(
      "RenameBlurred",
    );

    create.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    create.dispatchEvent(new MouseEvent("pointercancel", { bubbles: true }));
    editor.focus();
    create.focus();
    expect(subscriber.invokeMethodAsync).toHaveBeenCalledTimes(2);
  } finally {
    sidebar.unobserve();
  }
});

it("only connects a mounted editor with a window identity and takes that window's recovery", async () => {
  const { sidebar, begin, getCurrent, sendMessage, editor, connect } =
    await fixture();
  getCurrent.mockResolvedValueOnce({});
  await begin();
  const lateWindow = begin();
  editor.remove();
  await lateWindow;
  await begin();
  expect(connect).not.toHaveBeenCalled();

  const notice = { status: "Conflict", name: "draft" };
  sendMessage.mockResolvedValueOnce(notice);
  await expect(sidebar.takeRenameRecovery()).resolves.toEqual(notice);
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
    type: "take-rename-recovery",
    windowId: 7,
  });
  await expect(sidebar.takeRenameRecovery()).resolves.toBeNull();
  getCurrent.mockResolvedValueOnce({});
  await expect(sidebar.takeRenameRecovery()).resolves.toBeNull();
});

it("has no pending rename in a non-extension view", async () => {
  const sidebar =
    await import("../../src/SOCStash.Browser.Firefox/scripts/stashes/sidebar.js");
  await expect(sidebar.takeRenameRecovery()).resolves.toBeNull();
  await expect(sidebar.saveRename("draft")).rejects.toThrow("unavailable");
  await expect(sidebar.cancelRename()).resolves.toBeUndefined();
  await expect(
    sidebar.prepareRename({ invokeMethodAsync: vi.fn() }, "stash", null, ""),
  ).resolves.toBeUndefined();
});
