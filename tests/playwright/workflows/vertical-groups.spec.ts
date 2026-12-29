// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("vertical groups fill columns before scrolling within half the switcher", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.addInitScript((strings) => {
    const groups = Array.from({ length: 8 }, (_, i) => ({
      id: "group" + i,
      pattern: "site" + i + ".example",
      alias: "Site " + i,
    }));
    const stashes = groups.map(({ pattern }, i) => ({
      id: "00000000-0000-0000-0000-00000000000" + (i + 1),
      number: i + 1,
      pinned: i === 0,
      name: pattern,
      lastActivityAt: new Date(2026, 1, i + 1).toISOString(),
      pairs: [],
      creationUrl: "https://" + pattern + "/",
    }));
    const settings = { version: 1, groups, mode: "vertical-tabs" };
    const storage = { socstashSettings: settings };
    const signal = { addListener() {}, removeListener() {} };
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: {
        onChanged: signal,
        local: {
          get: async () => structuredClone(storage),
          set: async (data: object) => Object.assign(storage, data),
        },
      },
      permissions: { onAdded: signal, onRemoved: signal },
      runtime: {
        onMessage: signal,
        async sendMessage(command: { type: string }) {
          if (command.type === "activation-list") return [];
          if (command.type === "stash-read")
            return { state: { activeId: stashes[0].id, stashes } };
          return null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  await page.locator("#stash-switcher").click();
  const tabs = page.locator(".vertical-tabs .group-tabs");
  const buttons = tabs.getByRole("button");
  await expect(buttons).toHaveCount(8);
  const metrics = () =>
    tabs.evaluate((nav) => {
      const positions = Array.from(
        nav.children,
        (button) => button.getBoundingClientRect().left,
      );
      return {
        columns: new Set(positions).size,
        downFirst: positions[0] === positions[1],
        scrolls: nav.scrollHeight > nav.clientHeight,
        withinBudget:
          nav.getBoundingClientRect().width <=
          nav.parentElement!.clientWidth / 2,
      };
    });
  await expect.poll(metrics).toEqual({
    columns: 4,
    downFirst: true,
    scrolls: false,
    withinBudget: true,
  });
  await expect(buttons.first()).toHaveCSS("writing-mode", "vertical-rl");
  await expect(buttons.first()).toHaveCSS(
    "transform",
    "matrix(-1, 0, 0, -1, 0, 0)",
  );

  // Two rows would fit only if the grid ignored its padding.
  await page.setViewportSize({ width: 1280, height: 550 });
  await expect.poll(metrics).toEqual({
    columns: 8,
    downFirst: false,
    scrolls: false,
    withinBudget: true,
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 196, height: 550 });
  await expect.poll(metrics).toEqual({
    columns: 1,
    downFirst: true,
    scrolls: true,
    withinBudget: true,
  });
  await buttons.first().press("End");
  await expect(buttons.last()).toBeFocused();
  await expect(buttons.last()).toBeInViewport();
  expect(await tabs.evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);
  await buttons.last().press("Home");
  await expect(buttons.first()).toBeFocused();
  await expect(buttons.first()).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
});
