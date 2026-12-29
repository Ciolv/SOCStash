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

test("action menus share icon and text styles and moves accept a section's middle rows", async ({
  context,
}) => {
  test.setTimeout(60000);
  const fixture = await sidebarFixture(context);
  const keys = Array.from({ length: 9 }, (_, index) => "field." + index);
  let snapshot = await fixture.capture("transfer");
  for (const key of keys) snapshot = await fixture.capture(key);
  async function edit(command: object) {
    const stash = snapshot.state.stashes[0];
    snapshot = await fixture.send({
      type: "stash-section",
      id: stash.id,
      noteVersion: 0,
      section: { ...command, revision: stash.evidenceRevision },
    });
    return snapshot.state.stashes[0].subStashes.at(-1)!.id;
  }
  await edit({ action: "create", name: "Web", seq: 1 });
  const to = await edit({ action: "create", name: "VPN" });
  for (const [index] of keys.entries())
    await edit({ action: "move", seq: index + 2, to });
  const page = await fixture.open(1100);
  await page.setViewportSize({ width: 380, height: 1100 });
  const web = page.locator(".sub-section").filter({ hasText: "Web" });
  const vpn = page.locator(".sub-section").filter({ hasText: "VPN" });
  const stash = page.locator(".stash-header .stash-menu-toggle");
  await stash.press("Enter");
  const style = (element: HTMLElement) => {
    const css = getComputedStyle(element);
    return [css.fontSize, css.fontWeight, css.gap, css.padding, css.color];
  };
  const expected = await page
    .locator(".stash-header .stash-menu button")
    .first()
    .evaluate(style);
  await stash.press("Escape");
  for (const trigger of [
    page.getByRole("button", { name: "Captured fields actions" }),
    web.locator(".section-actions"),
  ]) {
    await trigger.press("Enter");
    const menu = page.locator(".section-menu:visible");
    const first = menu.locator("button").first();
    await expect(first).toBeFocused();
    expect(await first.evaluate(style)).toEqual(expected);
    await expect(menu.locator("button:not(:has(svg.symbolic))")).toHaveCount(0);
    await expect(menu.locator("hr").first()).toBeVisible();
    await page.setViewportSize({ width: 196, height: 640 });
    await expect(menu).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.setViewportSize({ width: 380, height: 1100 });
  }
  const grip = web.locator(".pair-grip");
  const middle = vpn.locator(".stash-value").nth(4);
  // Pause a body drop long enough to inspect its translated hint on a compact sidebar.
  await page.setViewportSize({ width: 196, height: 640 });
  const heading = vpn.locator(".section-heading");
  const hint = await heading.getAttribute("data-drop");
  await heading.evaluate((node) => {
    node.dataset.drop = "Hier in diesem Unterabschnitt ablegen";
  });
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  await grip.dispatchEvent("dragstart", { dataTransfer });
  await middle.dispatchEvent("dragover", { dataTransfer, clientY: 300 });
  await expect(heading).toHaveCSS("flex-wrap", "wrap");
  expect(
    await heading.evaluate((node) => node.scrollWidth <= node.clientWidth),
  ).toBe(true);
  await grip.dispatchEvent("dragend", { dataTransfer });
  await dataTransfer.dispose();
  await heading.evaluate((node, value) => {
    node.dataset.drop = value!;
  }, hint);
  await page.setViewportSize({ width: 380, height: 1100 });
  await grip.dragTo(page.locator(".fields-heading h2"));
  await expect(web.locator(".stash-key")).toHaveText("transfer");
  await grip.dragTo(middle);
  await expect(vpn.locator(".stash-key")).toHaveText(["transfer", ...keys]);
  await expect(web.locator(".stash-key")).toHaveCount(0);
  await page.locator(".toast").getByText("Undo").click();
  await expect(web.locator(".stash-key")).toHaveText("transfer");
  await web.locator(".pair-more").click();
  await page.locator("#pair-actions").getByText("Link to…").click();
  await page.locator("#section-dialog").getByText("VPN").click();
  await expect(web.locator(".shared-label")).toBeVisible();
  await grip.dragTo(middle);
  await expect(web.locator(".stash-key")).toHaveCount(0);
  await expect(vpn.locator(".stash-key")).toHaveText(["transfer", ...keys]);
  await expect(vpn.locator(".shared-label")).toHaveCount(0);
});
