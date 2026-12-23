// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import {
  observe,
  prepareUrlEditor,
  unobserve,
} from "../../src/SOCStash.Browser.Firefox/scripts/stashes/sidebar.js";

afterEach(() => {
  unobserve();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function signal() {
  return { addListener: vi.fn(), removeListener: vi.fn() };
}

it("refreshes URL availability on active page loads in this window until disposal", async () => {
  const onUpdated = signal();
  const onActivated = signal();
  vi.stubGlobal("browser", {
    runtime: { onMessage: signal() },
    windows: { getCurrent: async () => ({ id: 9 }) },
    tabs: { onUpdated, onActivated },
    permissions: { onAdded: signal(), onRemoved: signal() },
    storage: { onChanged: signal() },
  });
  const invokeMethodAsync = vi.fn().mockResolvedValue(undefined);
  observe({ invokeMethodAsync });
  await vi.waitFor(() => expect(onUpdated.addListener).toHaveBeenCalledOnce());
  const [loaded] = onUpdated.addListener.mock.calls[0];
  const [switched] = onActivated.addListener.mock.calls[0];
  const tab = { active: true, windowId: 9 };
  loaded(5, { status: "loading" }, tab);
  loaded(6, { status: "complete" }, { ...tab, active: false });
  loaded(7, { status: "complete" }, { ...tab, windowId: 8 });
  switched({ windowId: 8 });
  expect(invokeMethodAsync).not.toHaveBeenCalled();
  loaded(5, { status: "complete" }, tab);
  expect(invokeMethodAsync).toHaveBeenCalledExactlyOnceWith(
    "RefreshUrlAvailability",
  );
  unobserve();
  expect(onUpdated.removeListener).toHaveBeenCalledWith(loaded);
  expect(onActivated.removeListener).toHaveBeenCalledWith(switched);
});

it("strips pasted credentials before sending the draft to the URL session", async () => {
  const port = {
    onMessage: signal(),
    onDisconnect: signal(),
    postMessage: vi.fn(),
    disconnect: vi.fn(),
  };
  vi.stubGlobal("browser", {
    windows: { getCurrent: async () => ({ id: 9 }) },
    runtime: { connect: () => port },
  });
  document.body.innerHTML =
    '<input class="stash-url-input"><span class="stash-url-credentials" hidden></span>';
  await prepareUrlEditor({ invokeMethodAsync: vi.fn() }, "owner", {
    expectedUrl: null,
    expectedSource: null,
    url: null,
  });
  const editor = document.querySelector("input")!;
  editor.value = "https://user:secret@Example.test:443/?a=b#record";
  editor.dispatchEvent(
    new InputEvent("input", { inputType: "insertFromPaste" }),
  );
  const url = "https://Example.test:443/?a=b#record";
  expect(editor.value).toBe(url);
  expect(document.querySelector("span")!.hidden).toBe(false);
  expect(port.postMessage).toHaveBeenLastCalledWith({
    type: "url-edit-input",
    draft: { url, removedCredentials: true },
  });
  expect(JSON.stringify(port.postMessage.mock.calls)).not.toContain("secret");
});
