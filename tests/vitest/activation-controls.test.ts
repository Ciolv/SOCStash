// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import {
  list,
  importSites,
  cancelSites,
  confirmSites,
  exportSites,
  observe,
  remove,
  requestAccess,
  save,
  translate,
} from "../../src/SOCStash.Browser.Firefox/scripts/activation/sidebar.js";

afterEach(() => vi.unstubAllGlobals());

const pattern = "https://example.test/*";

it.each([true, false])(
  "forwards the browser permission decision %s after activation begins",
  async (granted) => {
    const began = Promise.withResolvers<void>();
    const permission = Promise.withResolvers<boolean>();
    const sendMessage = vi.fn().mockReturnValueOnce(began.promise);
    const request = vi.fn().mockReturnValue(permission.promise);
    const entry = { pattern, status: granted ? "active" : "denied" };
    sendMessage.mockResolvedValue([entry]);
    vi.stubGlobal("browser", {
      runtime: { sendMessage },
      permissions: { request },
    });

    const result = requestAccess(pattern);
    const begin = sendMessage.mock.calls[0][0];
    expect(begin).toMatchObject({
      type: "activation-begin",
      pattern,
      token: expect.any(String),
    });
    expect(request).toHaveBeenCalledExactlyOnceWith({ origins: [pattern] });
    permission.resolve(granted);
    await Promise.resolve();
    expect(sendMessage).toHaveBeenCalledOnce();
    began.resolve();
    await expect(result).resolves.toEqual([entry]);
    expect(sendMessage).toHaveBeenLastCalledWith({
      type: "activation-save",
      pattern,
      token: begin.token,
      granted,
    });
  },
);

it("requests only the scheme and host for a constrained entry", async () => {
  const sendMessage = vi.fn().mockResolvedValue([]);
  const request = vi.fn();
  vi.stubGlobal("browser", {
    runtime: { sendMessage },
    permissions: { request },
  });
  const restricted = "https://example.test:8443/specific?q=1";
  await requestAccess(restricted);
  await list();
  await remove(restricted);
  expect(sendMessage.mock.calls).toEqual([
    [
      expect.objectContaining({
        type: "activation-begin",
        pattern: restricted,
      }),
    ],
    [expect.objectContaining({ type: "activation-save", pattern: restricted })],
    [{ type: "activation-list" }],
    [{ type: "activation-remove", pattern: restricted }],
  ]);
  expect(request).toHaveBeenCalledExactlyOnceWith({ origins: [pattern] });
});

it("uses available browser labels and falls back to English or the message key", async () => {
  const fetchMessages = vi.fn().mockResolvedValue({
    json: async () => ({ inactive: { message: "Inactive" } }),
  });
  vi.stubGlobal("fetch", fetchMessages);
  vi.stubGlobal("browser", {
    i18n: { getMessage: (key: string) => (key === "active" ? "Aktiv" : "") },
  });

  await expect(translate(["active"])).resolves.toEqual({ active: "Aktiv" });
  expect(fetchMessages).not.toHaveBeenCalled();
  await expect(translate(["active", "inactive", "unknown"])).resolves.toEqual({
    active: "Aktiv",
    inactive: "Inactive",
    unknown: "unknown",
  });
  expect(fetchMessages).toHaveBeenCalledOnce();

  vi.stubGlobal("browser", undefined);
  await expect(list()).resolves.toEqual([]);
  await expect(translate(["inactive"])).resolves.toEqual({
    inactive: "Inactive",
  });
});

it("refreshes the sidebar for grant, revocation, and local activation changes only", () => {
  const onChanged = vi.fn();
  const onMessage = vi.fn();
  const onAdded = vi.fn();
  const onRemoved = vi.fn();
  const invokeMethodAsync = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("browser", {
    runtime: { onMessage: { addListener: onMessage } },
    storage: { onChanged: { addListener: onChanged } },
    permissions: {
      onAdded: { addListener: onAdded },
      onRemoved: { addListener: onRemoved },
    },
  });
  observe({ invokeMethodAsync });
  const changed = onChanged.mock.calls[0][0];
  changed({ siteActivation: {} }, "session");
  changed({ unrelated: {} }, "local");
  expect(invokeMethodAsync).not.toHaveBeenCalled();
  changed({ siteActivation: {} }, "local");
  onAdded.mock.calls[0][0]();
  onRemoved.mock.calls[0][0]();
  expect(invokeMethodAsync.mock.calls).toEqual(
    Array(3).fill(["RefreshActivation"]),
  );
  invokeMethodAsync.mockClear();
  const receive = onMessage.mock.calls[0][0];
  receive({ type: "stash-shortcut-changed" });
  receive({ type: "stash-shortcut-binding-changed" });
  expect(invokeMethodAsync.mock.calls).toEqual([
    ["RefreshShortcut"],
    ["RefreshShortcutBinding"],
  ]);
});

it("leaves cancellation alone and resets selection even on read failure", async () => {
  const sendMessage = vi.fn().mockResolvedValue({ error: "sitesInvalid" });
  vi.stubGlobal("browser", { runtime: { sendMessage } });
  const input = { value: "file", files: [] } as unknown as HTMLInputElement;
  expect(await importSites(input)).toBeNull();
  const text = vi
    .fn()
    .mockRejectedValueOnce(new Error("read"))
    .mockResolvedValue("data");
  Object.assign(input, { files: [{ text }] });
  await expect(importSites(input)).rejects.toThrow("read");
  expect(input.value).toBe("");
  expect(sendMessage).not.toHaveBeenCalled();
  await importSites(input);
  expect(sendMessage).toHaveBeenCalledWith({
    type: "sites-import",
    raw: "data",
  });
});

it("releases the local download URL after the click", async () => {
  const click = vi.fn();
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("browser", { runtime: { sendMessage: async () => "{}" } });
  vi.stubGlobal("URL", {
    createObjectURL: () => "blob:sites",
    revokeObjectURL,
  });
  vi.stubGlobal("document", { createElement: () => ({ click }) });
  vi.useFakeTimers();
  try {
    await exportSites();
    expect(click).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:sites");
  } finally {
    vi.useRealTimers();
  }
});

it("requests both shorthand origins immediately and records one decision", async () => {
  const request = vi.fn().mockResolvedValue(false);
  const sendMessage = vi.fn().mockResolvedValue([]);
  vi.stubGlobal("browser", {
    permissions: { request },
    runtime: { sendMessage },
  });
  const result = save("EXAMPLE.test");
  expect(request).toHaveBeenCalledExactlyOnceWith({
    origins: ["https://*.example.test/*", "http://*.example.test/*"],
  });
  await result;
  expect(sendMessage).toHaveBeenCalledTimes(2);
  expect(sendMessage).toHaveBeenLastCalledWith({
    type: "activation-save",
    pattern: "EXAMPLE.test",
    token: sendMessage.mock.calls[0][0].token,
    granted: false,
  });
  await expect(save("file:///example")).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
  expect(sendMessage).toHaveBeenCalledTimes(2);
});

it("cancels the prompt token if the browser cannot request access", async () => {
  const request = vi.fn().mockRejectedValue(new Error("Unavailable"));
  const sendMessage = vi.fn().mockResolvedValue([]);
  vi.stubGlobal("browser", {
    permissions: { request },
    runtime: { sendMessage },
  });
  await expect(save(pattern)).rejects.toThrow("Unavailable");
  expect(sendMessage).toHaveBeenLastCalledWith({
    type: "activation-cancel",
    pattern,
    token: sendMessage.mock.calls[0][0].token,
  });
});

it("discards canceled site reviews and only confirms the most recent preview", async () => {
  const raw = JSON.stringify({ schemaVersion: 1, entries: [pattern] });
  const input = {
    value: "",
    files: [{ text: async () => raw }],
  } as unknown as HTMLInputElement;
  const counts = { imported: 1, duplicates: 0, skipped: 0 };
  const preview = { counts, sites: [{ pattern, active: false }] };
  const refreshed = { counts, sites: [{ pattern, active: true }] };
  const sendMessage = vi
    .fn()
    .mockResolvedValueOnce({ preview })
    .mockResolvedValueOnce({ preview })
    .mockResolvedValueOnce({ preview: refreshed })
    .mockResolvedValueOnce(counts);
  vi.stubGlobal("browser", { runtime: { sendMessage } });
  await importSites(input);
  cancelSites();
  expect(() => confirmSites()).toThrow();
  expect(sendMessage).toHaveBeenCalledTimes(1);
  await importSites(input);
  expect(await confirmSites()).toEqual({ preview: refreshed });
  expect(await confirmSites()).toEqual(counts);
  expect(sendMessage).toHaveBeenLastCalledWith({
    type: "sites-import",
    raw,
    confirmed: JSON.stringify(refreshed),
  });
  expect(() => confirmSites()).toThrow();
});
