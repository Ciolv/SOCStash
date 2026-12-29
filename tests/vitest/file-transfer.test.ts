// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { afterEach, expect, it, vi } from "vitest";
import { downloadGroups } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/groups.js";
import { readStatistics } from "../../src/SOCStash.Browser.Firefox/scripts/stashes/statistics.js";
import { readTemplates } from "../../src/SOCStash.Browser.Firefox/scripts/templates/library.js";
import { importSites } from "../../src/SOCStash.Browser.Firefox/scripts/activation/sidebar.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function input(file?: File) {
  return {
    files: file ? [file] : [],
    value: file?.name ?? "",
  } as unknown as HTMLInputElement;
}

it.each([readTemplates, readStatistics])(
  "rejects malformed UTF-8 before review and permits retry (%s)",
  async (read) => {
    expect(await read(input())).toBeNull();
    const field = input(new File([new Uint8Array([0xff])], "invalid.json"));
    await expect(read(field)).rejects.toThrow(TypeError);
    expect(field.value).toBe("");
  },
);

it("keeps replacement decoding for site imports", async () => {
  const sendMessage = vi.fn().mockResolvedValue({});
  vi.stubGlobal("browser", { runtime: { sendMessage } });
  const field = input(new File([new Uint8Array([0xff])], "sites.json"));
  await importSites(field);
  expect(sendMessage).toHaveBeenCalledWith({ type: "sites-import", raw: "�" });
  expect(field.value).toBe("");
});

it("releases the group JSON URL even if the click fails", async () => {
  vi.useFakeTimers();
  const revokeObjectURL = vi.fn();
  const createObjectURL = vi.fn((blob: Blob) => "blob:" + blob.type);
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  vi.stubGlobal("browser", {});
  const link = {
    href: "",
    download: "",
    click() {
      throw new Error("blocked");
    },
  };
  vi.stubGlobal("document", { createElement: () => link });
  await expect(downloadGroups()).rejects.toThrow("blocked");
  expect(link.download).toBe("socstash-groups-v1.json");
  expect(link.href).toBe("blob:application/json");
  expect(revokeObjectURL).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(revokeObjectURL).toHaveBeenCalledWith(link.href);
});
