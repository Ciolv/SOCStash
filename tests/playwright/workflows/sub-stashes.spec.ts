// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { observeClipboard, sidebarFixture } from "./sidebar-fixture";

test("organize a shared field with keyboard, drag, unlink and Undo", async ({
  context,
}) => {
  test.setTimeout(90000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await fixture.capture("host.name");
  const page = await fixture.open();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const fieldMenu = page.locator("#pair-actions");
  const dialog = page.locator("#section-dialog");
  for (const name of ["Web", "VPN"]) {
    await expect(button("New sub-stash")).toBeEnabled();
    await button("New sub-stash").press("Enter");
    await dialog.getByRole("textbox").fill(name);
    await dialog.getByRole("textbox").press("Enter");
    await expect(dialog).toBeHidden();
    await expect(
      page.locator(".section-toggle").filter({ hasText: name }),
    ).toBeVisible();
  }
  const web = page.locator(".sub-section").filter({ hasText: "Web" });
  const vpn = page.locator(".sub-section").filter({ hasText: "VPN" });
  await web.locator(".section-toggle").click();
  await expect(web.locator(".section-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(web.locator(".section-toggle")).toBeEnabled();
  await page.locator(".pair-grip").dragTo(web.locator(".section-toggle"));
  await expect(web.locator(".stash-key")).toHaveText("host.name");
  await web.locator(".stash-key").press("Shift+F10");
  await fieldMenu.getByText("Link to…").click();
  await dialog.getByText("VPN").click();
  await expect(page.locator(".stash-value")).toHaveCount(2);
  await expect(page.locator(".shared-label")).toHaveCount(2);
  await button("Captured fields actions").click();
  await button("Copy grouped").click();
  await expect
    .poll(() => copies.at(-1))
    .toMatch(/Web[\s\S]+host.name[\s\S]+VPN[\s\S]+host.name/);
  await vpn.locator(".pair-more").click();
  await fieldMenu.getByText("Unlink", { exact: true }).click();
  await expect(vpn.locator(".edit-field")).toBeFocused();
  await vpn.locator(".edit-field").fill("corrected");
  await vpn.locator(".edit-field").press("Enter");
  await expect(vpn.locator(".stash-value")).toHaveText("corrected");
  await expect(web.locator(".stash-value")).toHaveText("fixture-value");
  await vpn.locator(".section-actions").click();
  await button("Delete sub-stash").click();
  await dialog.getByText("Move fields to parent").click();
  await expect(vpn).toHaveCount(0);
  await page
    .locator(".toast")
    .filter({ hasText: "VPN" })
    .getByText("Undo")
    .first()
    .click();
  await expect(vpn.locator(".stash-value")).toHaveText("corrected");
  await page.locator(".stash-header .stash-menu-toggle").click();
  await page.locator(".stash-header [id^=clear-]").click();
  await button("Clear fields and sub-stashes").click();
  await expect(page.locator(".sub-section")).toHaveCount(0);
  await expect(page.locator(".stash-key")).toHaveCount(0);
});
