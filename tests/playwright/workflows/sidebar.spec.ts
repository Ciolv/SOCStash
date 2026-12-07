// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";

test("the Blazor host renders site management", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Manage sites", exact: true }),
  ).toBeVisible();
});
