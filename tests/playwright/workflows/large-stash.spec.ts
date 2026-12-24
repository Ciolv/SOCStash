// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("a thousand pairs defer distant controls and reveal keyboard focus", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 640 });
  await page.addInitScript((strings) => {
    const id = "00000000-0000-0000-0000-000000000001";
    const time = "2026-01-01T00:00:00Z";
    const pairs = Array.from({ length: 1000 }, (_, i) => ({
      key: "field" + i,
      value: "long value ".repeat(10),
      seq: i + 1,
      position: i + 1,
      captureTimestamp: time,
      sourceUrl: "",
      pageTitle: "",
      captureMethod: "selection",
    }));
    const state = {
      activeId: id,
      stashes: [
        {
          id,
          number: 1,
          lastActivityAt: time,
          captureCount: pairs.length,
          pairs,
        },
      ],
    };
    const ignore = { addListener() {}, removeListener() {} };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      storage: { onChanged: ignore },
      permissions: { onAdded: ignore, onRemoved: ignore },
      runtime: {
        onMessage: ignore,
        sendMessage: async ({ type }: { type: string }) =>
          type === "activation-list" ? [] : { state },
      },
    });
  }, messages);
  await openStashSidebar(page);
  const rows = page.locator(".stash-pairs li");
  await expect(rows).toHaveCount(1000);
  const rendered = (index: number) =>
    rows
      .nth(index)
      .locator(".stash-key")
      .evaluate((el) => el.checkVisibility({ contentVisibilityAuto: true }));
  await expect.poll(() => rendered(999)).toBe(false);
  await rows.last().focus();
  await expect(rows.last()).toBeInViewport();
  await expect.poll(() => rendered(999)).toBe(true);
  await expect.poll(() => rendered(0)).toBe(false);
  await page.keyboard.press("Tab");
  await expect(rows.last().locator(".stash-key")).toBeFocused();
  await page.keyboard.press("Shift+F10");
  await expect(page.locator("#pair-actions")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(rows.last().locator(".pair-more")).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
});
