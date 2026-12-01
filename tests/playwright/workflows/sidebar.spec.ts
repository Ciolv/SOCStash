// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";

test("the Blazor host renders its home page", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Hello, world!", exact: true }),
  ).toBeVisible();
});
