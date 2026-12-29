// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type Page } from "@playwright/test";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

async function openLargeStash(page: Page, grouped = false) {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 640 });
  await page.addInitScript(
    ({ strings, grouped }) => {
      const section = "00000000-0000-0000-0000-000000000002";
      const id = "00000000-0000-0000-0000-000000000001";
      const time = "2026-01-01T00:00:00Z";
      const pairs = Array.from({ length: 1000 }, (_, i) => ({
        key: "field" + i,
        value: "long value ".repeat(10),
        seq: i + 1,
        position: i + 1,
        trace:
          grouped && i === 999
            ? { members: [section], blocked: [], sources: [] }
            : undefined,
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
            subStashes: grouped ? [{ id: section, name: "Alert" }] : [],
            pairs,
          },
        ],
      };
      const ignore = { addListener() {}, removeListener() {} };
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) =>
            strings[key]?.message ?? "",
        },
        storage: { onChanged: ignore },
        permissions: { onAdded: ignore, onRemoved: ignore },
        runtime: {
          onMessage: ignore,
          sendMessage: async ({ type }: { type: string }) =>
            type === "activation-list" ? [] : { state },
        },
      });
    },
    { strings: messages, grouped },
  );
  await openStashSidebar(page);
}

test("a thousand pairs defer distant controls and reveal keyboard focus", async ({
  page,
}) => {
  await openLargeStash(page);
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

test("a single field in a section keeps its global marker and uses the section menu conventions", async ({
  page,
}) => {
  await openLargeStash(page, true);
  const section = page.locator(".sub-section");
  await expect(section.locator("li")).toHaveAttribute("value", "1000");
  const padding = await page
    .locator(".stash-pairs")
    .evaluateAll((lists) =>
      lists.map((list) => getComputedStyle(list).paddingInlineStart),
    );
  expect(padding).toHaveLength(2);
  expect(padding[0]).toBe(padding[1]);
  expect(parseFloat(padding[0])).toBeGreaterThan(30);

  for (const selector of [".section-actions", ".pair-more"]) {
    const trigger = section.locator(selector);
    await trigger.press("Enter");
    const menu = page.locator(".action-menu:popover-open");
    const buttons = menu.locator("button:visible");
    await expect(buttons.first()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(buttons.last()).toBeFocused();
    await expect(buttons.last()).toHaveClass(/danger/);
    await page.keyboard.press("ArrowDown");
    await expect(buttons.first()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(buttons.nth(1)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
});
