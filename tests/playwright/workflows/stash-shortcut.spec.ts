// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import { openSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("an inactive shortcut offers explicit activation in a narrow sidebar and discards stale offers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 700 });
  const pattern = "https://fixture.test/*";
  await page.addInitScript(
    ({ strings, pattern }) => {
      type Offer = { id: string; pattern?: string; restore?: boolean } | null;
      let offer: Offer = { id: "initial", pattern };
      const listeners = new Set<(message: { type: string }) => void>();
      const siteEntries: { pattern: string; status: string }[] = [];
      const actions: string[] = [];
      Reflect.set(globalThis, "shortcutFixture", {
        actions,
        change: (next: Offer) => {
          offer = next;
          listeners.forEach((listen) =>
            listen({ type: "stash-shortcut-changed" }),
          );
        },
      });
      const ignore = { addListener: () => undefined };
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) =>
            strings[key]?.message ?? "",
        },
        windows: { getCurrent: async () => ({ id: 1 }) },
        storage: { onChanged: ignore },
        permissions: {
          onAdded: ignore,
          onRemoved: ignore,
          request: async () => {
            actions.push("request");
            return false;
          },
        },
        runtime: {
          onMessage: {
            addListener: (listener: (message: { type: string }) => void) =>
              listeners.add(listener),
            removeListener: (listener: (message: { type: string }) => void) =>
              listeners.delete(listener),
          },
          sendMessage: async (message: { type: string }) => {
            if (message.type === "stash-shortcut-offer") return offer;
            if (message.type === "stash-shortcut-dismiss") offer = null;
            if (message.type === "activation-save")
              siteEntries.push({ pattern, status: "denied" });
            if (message.type.startsWith("activation-")) return siteEntries;
            if (message.type === "stash-create") actions.push("create");
            return null;
          },
        },
      });
    },
    { strings: messages, pattern },
  );
  await openSidebar(page);
  const offer = page.getByRole("region", { name: "Create a stash" });
  await expect(offer.getByText(pattern)).toBeVisible();
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "shortcutFixture").actions,
    ),
  ).toEqual([]);
  await offer
    .getByRole("button", { name: "Enable on this site" })
    .press("Enter");
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Inactive: access was denied." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "shortcutFixture").actions,
    ),
  ).toEqual(["request"]);
  await page.evaluate((pattern) => {
    Reflect.get(globalThis, "shortcutFixture").change({
      id: "retry",
      pattern,
      restore: true,
    });
  }, pattern);
  await expect(
    offer.getByRole("button", { name: "Restore site access" }),
  ).toBeVisible();
  await page.evaluate(() =>
    Reflect.get(globalThis, "shortcutFixture").change({ id: "unsupported" }),
  );
  await expect(
    offer.getByText("The current site is unavailable."),
  ).toBeVisible();
  await expect(offer.getByRole("button")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
});
