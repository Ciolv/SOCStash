// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, type Page } from "@playwright/test";

export async function openStashSidebar(
  page: Page,
  navigation: "open" | "reload" = "open",
) {
  await page.bringToFront();
  if (navigation === "reload") await page.reload();
  else await page.goto("/");
  await waitForStashReady(page);
}

async function waitForStashReady(page: Page) {
  // Blazor reads the stash after navigation. Keep this view in front until it renders.
  await expect(
    page.locator('.stash-list [aria-current="true"]'),
    "sidebar should render its active stash after loading",
  ).toBeVisible({ timeout: 15_000 });
}
