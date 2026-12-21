// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, type Page } from "@playwright/test";

type Navigation = "open" | "reload";

export async function openSidebar(page: Page, navigation: Navigation = "open") {
  await page.bringToFront();
  if (navigation === "reload") await page.reload();
  else await page.goto("/");
  // Blazor enables Add site after loading translations and registering observers.
  await expect(
    page.locator('.managed-sites button[type="submit"]'),
    "sidebar should enable site management after initialization",
  ).toBeEnabled({ timeout: 15_000 });
}

export async function openStashSidebar(
  page: Page,
  navigation: Navigation = "open",
) {
  await openSidebar(page, navigation);
  await waitForStashReady(page);
}

async function waitForStashReady(page: Page) {
  // Blazor reads the stash after navigation. Keep this view in front until it renders.
  await expect(
    page.locator('.stash-list [aria-current="true"]'),
    "sidebar should render its active stash after loading",
  ).toBeVisible({ timeout: 15_000 });
}
