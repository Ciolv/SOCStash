// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { exportFile } from "../../src/SOCStash.Browser.Firefox/scripts/templates/library.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function fixture(granted: boolean, state: string) {
  vi.useFakeTimers();
  const download = vi.fn(async () => 42);
  const request = vi.fn(async () => granted);
  const onChanged = { addListener: vi.fn(), removeListener: vi.fn() };
  const search = vi.fn(async () => [{ state }]);
  vi.stubGlobal("browser", {
    permissions: { request },
    downloads: { download, search, onChanged },
  });
  return { download, request, onChanged, search };
}

it("keeps unavailable templates when the permission request is declined", async () => {
  const { request, download } = fixture(false, "complete");
  expect(await exportFile("{}", true)).toBe(false);
  expect(request).toHaveBeenCalledWith({ permissions: ["downloads"] });
  expect(download).not.toHaveBeenCalled();
});

it("checks completion even for a download that finishes immediately", async () => {
  const { onChanged, search } = fixture(true, "complete");
  expect(await exportFile("{}", true)).toBe(true);
  expect(search).toHaveBeenCalledWith({ id: 42 });
  expect(onChanged.removeListener).toHaveBeenCalledOnce();
});

it("ignores other downloads and blocks deletion after interruption", async () => {
  const { onChanged } = fixture(true, "in_progress");
  const pending = exportFile("{}", true);
  await vi.advanceTimersByTimeAsync(0);
  const listener = onChanged.addListener.mock.calls[0][0];
  listener({ id: 50, state: { current: "complete" } });
  expect(onChanged.removeListener).not.toHaveBeenCalled();
  listener({ id: 42, state: { current: "interrupted" } });
  expect(await pending).toBe(false);
  expect(onChanged.removeListener).toHaveBeenCalledOnce();
});
