// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expectTransferNotice, preferences } from "./preferences";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("settings review distinguishes unsupported versions and invalid fields", async ({
  page,
}) => {
  test.setTimeout(60_000);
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
  await page.emulateMedia({ colorScheme: "dark" });
  const groups = page.locator(".group-settings");
  await groups.getByText("Export settings").click();
  await expectTransferNotice(groups, "Download requested.");
  await review({ version: 2 });
  const alert = page.getByRole("alert").filter({ hasText: "Error" });
  await expect(alert.locator("strong")).toHaveText("Error");
  await expect(alert).toHaveCSS("color", "rgb(255, 170, 165)");
  await expect(alert).toHaveCSS("border-inline-start-style", "solid");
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
  expect(await alert.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await preferences(page, "retention");
  await expect(alert).toBeHidden();
  await preferences(page, "groups");
  const incoming = {
    version: 1,
    mode: "all",
    selected: "",
    idleMinutes: 45,
    groups: [
      {
        id: "operations",
        pattern: "one.test",
        alias: "Operations",
        poolId: "elastic",
      },
    ],
    pools: [
      { id: "elastic", name: "Elastic", members: ["kql"], defaultId: "kql" },
    ],
  };
  await review(incoming);
  const preview = page.getByRole("group", { name: "Review changes" });
  await expect(preview.locator("h3 .preference-symbol")).toHaveCount(3);
  await expect(preview).toContainText("Operations (one.test)");
  await expect(preview.getByText("Add pool")).toBeVisible();
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await preview.getByRole("button", { name: "Cancel" }).press("Enter");
  await expect(preview).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("written"))).toBeNull();
  await expect(page.locator(".toast .transfer-notice")).toHaveCount(0);
  await review(incoming);
  await preview.getByText("Apply settings").click();
  await expectTransferNotice(groups, "Group settings imported.");
});
