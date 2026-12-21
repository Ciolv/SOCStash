// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";

export async function preferences(page: Page, destination: string) {
  await page.locator("#application-menu").press("Enter");
  await page.locator("#preferences-open").press("Enter");
  await page.locator(`[data-destination=${destination}]`).press("Enter");
}
