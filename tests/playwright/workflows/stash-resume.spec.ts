// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { preferences } from "./preferences";
import { expect, loadScript, test } from "./coverage-fixture";
import { openSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("resume actions precede page controls without taking focus and disappear on Escape or timeout", async ({
  page,
}) => {
  await page.clock.install();
  await page.setContent('<button id="page">Page control</button>');
  await page.evaluate((strings) => {
    const replies: unknown[] = [];
    Reflect.set(globalThis, "replies", replies);
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      runtime: {
        connect: () => ({
          postMessage: (reply: unknown) => replies.push(reply),
          onMessage: {
            addListener: (receive: (message: unknown) => void) => {
              receive({ type: "capture-ready" });
              Reflect.set(globalThis, "offer", () =>
                receive({
                  type: "resume-banner",
                  token: "test",
                  label: "Alert",
                  count: 2,
                  activity: "2026-01-01T10:00:00Z",
                }),
              );
            },
          },
          onDisconnect: { addListener() {} },
        }),
      },
    });
  }, messages);
  await loadScript(page, "activation/instrumentation.js");
  const offer = () => page.evaluate(() => Reflect.get(globalThis, "offer")());
  const replies = () => page.evaluate(() => Reflect.get(globalThis, "replies"));
  await offer();
  expect(
    await page.evaluate(() => document.activeElement === document.body),
  ).toBe(true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await replies()).toEqual([
    { type: "resume-answer", token: "test", action: "activate" },
  ]);
  await offer();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  expect((await replies()).at(-1).action).toBe("dismiss");
  await offer();
  await page.clock.fastForward(15100);
  expect(await replies()).toHaveLength(3);
  await expect(
    page.getByRole("button", { name: "Page control" }),
  ).toBeVisible();
});

test("the sidebar restores a muted host and persists a disabled switch", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 700 });
  await page.addInitScript((strings) => {
    const saved = {
      resumeSettings: { enabled: true, minutes: 10, hosts: ["host.test"] },
    };
    const callbacks = new Set<(changes: object, area: string) => void>();
    const ignore = { addListener: () => undefined };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      permissions: { onAdded: ignore, onRemoved: ignore },
      storage: {
        onChanged: {
          addListener: (callback: (changes: object, area: string) => void) =>
            callbacks.add(callback),
        },
        local: {
          get: async () => saved,
          set: async (changes: object) => {
            Object.assign(saved, changes);
            callbacks.forEach((callback) => callback(changes, "local"));
          },
        },
      },
      runtime: {
        onMessage: ignore,
        sendMessage: async ({ type }: { type: string }) =>
          type === "activation-list" ? [] : null,
      },
    });
    Reflect.set(globalThis, "settings", saved);
  }, messages);
  await openSidebar(page);
  await preferences(page, "resume");
  const restore = page.getByRole("button", { name: "Ask again on host.test" });
  await restore.click();
  await expect(restore).toHaveCount(0);
  await page.getByLabel("Offer to activate").uncheck();
  await page.locator("#resume-minutes").fill("25");
  await page.getByRole("button", { name: "Save resume settings" }).click();
  await expect
    .poll(() =>
      page.evaluate(() => Reflect.get(globalThis, "settings").resumeSettings),
    )
    .toEqual({ enabled: false, minutes: 25, hosts: [] });
});
