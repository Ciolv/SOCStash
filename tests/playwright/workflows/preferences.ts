// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, type Locator, type Page } from "@playwright/test";

export async function preferences(page: Page, destination: string) {
  await page.locator("#application-menu").press("Enter");
  await page.locator("#preferences-open").press("Enter");
  await page.locator(`[data-destination=${destination}]`).press("Enter");
}

export async function expectSettingsAction(control: Locator) {
  await expect(control).toBeVisible();
  await expect(control.locator("svg")).toBeVisible();
  await expect(control).toHaveCSS("border-top-style", "solid");
  await expect(control).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
}

export async function expectFileActions(section: Locator, name: string) {
  await expectSettingsAction(
    section.getByRole("button", { name: /^Export/ }).first(),
  );
  await expectSettingsAction(section.locator(".file-pick"));
  const file = section.getByLabel(name);
  await expect(file).toHaveAttribute("type", "file");
  await file.focus();
  await expect(file).toBeFocused();
  await expect(section.locator(".file-pick")).toHaveCSS(
    "outline-style",
    "solid",
  );
}

export async function expectModal(panel: Locator, safeAction = "Cancel") {
  await expect(panel).toBeVisible();
  await expect(panel).toHaveRole("dialog");
  await expect(panel).toHaveAccessibleName(/\S/);
  await expect(panel.and(panel.page().locator(":modal"))).toBeVisible();
  await expect(
    panel.getByRole("button", { name: safeAction, exact: true }),
  ).toBeFocused();
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
}

export async function expectDeletion(panel: Locator) {
  await expectModal(panel);
  await expect(panel.locator("strong svg")).toBeVisible();
  const action = panel.locator(".destructive-action");
  await panel.page().mouse.move(0, 0);
  await expect(action).toHaveCSS("background-color", "rgb(165, 29, 45)");
  await action.hover();
  await expect(action).toHaveCSS("background-color", "rgb(130, 22, 37)");
  await expect(action).toHaveCSS("color", "rgb(255, 255, 255)");
}

export async function expectTransferNotice(panel: Locator, text: string) {
  const notice = panel.page().locator(".toast").filter({ hasText: text });
  await panel.page().mouse.move(0, 0);
  await expect(notice).toContainText(text);
  await expect(notice.locator(".transfer-notice svg")).toBeVisible();
  await expect(notice).toHaveCSS("border-inline-start-style", "solid");
  expect(await notice.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(notice).toHaveCount(0, { timeout: 8000 });
}
