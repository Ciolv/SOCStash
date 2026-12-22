// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { preferences } from "./preferences";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("settings review distinguishes unsupported versions and invalid fields", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 640 });
  await page.addInitScript((strings) => {
    const signal = { addListener() {}, removeListener() {} };
    const id = "00000000-0000-0000-0000-000000000001";
    const state = {
      activeId: id,
      stashes: [
        { id, number: 1, lastActivityAt: new Date().toISOString(), pairs: [] },
      ],
    };
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: {
        onChanged: signal,
        local: {
          get: async () => ({}),
          set: async () => localStorage.setItem("written", "yes"),
        },
      },
      permissions: { onAdded: signal, onRemoved: signal },
      runtime: {
        onMessage: signal,
        async sendMessage({ type }: { type: string }) {
          if (type === "activation-list") return [];
          return type === "stash-read" ? { state } : null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  await preferences(page, "groups");
  const review = (file: unknown) =>
    page.locator("#group-file").setInputFiles({
      name: "settings.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(file)),
    });
  await review({ version: 2 });
  await expect(page.getByText(messages.groupFileNewer.message)).toBeVisible();
  await review({
    version: 1,
    mode: "all",
    selected: "",
    groups: [{ id: "g", pattern: "one.test", alias: "a\nb" }],
  });
  await expect(
    page.getByText(/Invalid settings at \/groups\/0\/alias/),
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("written"))).toBeNull();
});
