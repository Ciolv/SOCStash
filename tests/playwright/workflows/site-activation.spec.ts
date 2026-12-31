// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import { openSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json";

test("sidebar rejects invalid input and requests both shorthand origins together", async ({
  page,
}) => {
  await page.addInitScript((strings) => {
    const signal = {
      addListener: () => undefined,
      removeListener: () => undefined,
    };
    const requests: string[][] = [];
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: { onChanged: signal },
      permissions: {
        onAdded: signal,
        onRemoved: signal,
        request: async ({ origins }: { origins: string[] }) => {
          requests.push(origins);
          return false;
        },
      },
      runtime: {
        onMessage: signal,
        sendMessage: async ({
          type,
          granted,
        }: {
          type: string;
          granted?: boolean;
        }) => {
          if (type === "activation-list") return [];
          if (
            type === "activation-save" &&
            granted === false &&
            requests.length === 1
          )
            return requests[0].map((pattern) => ({
              pattern,
              status: "denied",
            }));
          return null;
        },
      },
    });
  }, messages);
  await openSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-sites").click();
  const input = page.getByLabel("Site pattern");
  await page.setViewportSize({ width: 196, height: 640 });
  const draft = "https://example.test/alerts?status=open";
  const hint = page.locator("#site-query-hint");
  await input.fill(draft);
  await expect(input).toHaveAccessibleDescription(
    messages.siteQueryHint.message,
  );
  await expect(hint).toBeVisible();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(draft);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await input.fill(draft + "*");
  await expect(hint).toBeEmpty();
  await input.fill("file:///example");
  await input.press("Enter");
  await expect(page.getByText(messages.invalidPattern.message)).toBeVisible();
  await input.fill(draft);
  await expect(hint).toBeVisible();
  await expect(page.getByText(messages.invalidPattern.message)).toBeHidden();
  await input.fill("Example.test");
  await input.press("Enter");
  await expect(page.locator(".managed-sites .site-pattern")).toHaveText([
    "https://*.example.test/*",
    "http://*.example.test/*",
  ]);
  await expect(
    page.getByRole("button", { name: /^Grant access:/ }),
  ).toHaveCount(2);
  await expect(input).toHaveValue("");
  await page.setViewportSize({ width: 360, height: 640 });
  const grant = page.getByRole("button", { name: /^Grant access:/ }).first();
  const remove = page.getByRole("button", { name: /^Remove:/ }).first();
  expect(await grant.evaluate((button) => button.clientHeight)).toBe(
    await remove.evaluate((button) => button.clientHeight),
  );
});
