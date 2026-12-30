// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";

test("the missing route uses the browser language and wraps", async ({
  page,
}) => {
  const title = "Seite nicht gefunden";
  const description =
    "Der gesuchte Inhalt ist an dieser Stelle leider nicht verfügbar.";
  await page.addInitScript(
    (messages) => {
      Object.assign(globalThis, {
        browser: {
          i18n: {
            getMessage: (id: keyof typeof messages) => messages[id],
          },
        },
      });
    },
    { notFoundHeading: title, notFoundDescription: description },
  );
  await page.goto("/not-found");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText(description)).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const width of [196, 610, 990]) {
      await page.setViewportSize({ width, height: 640 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});
