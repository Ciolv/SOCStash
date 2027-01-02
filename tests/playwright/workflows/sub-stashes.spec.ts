// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expectModal } from "./preferences";
import { expect, test } from "./coverage-fixture";
import {
  observeClipboard,
  sidebarFixture,
  sidebarWidth,
} from "./sidebar-fixture";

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
  await expect(fieldMenu.locator("[data-field-action=unlink]")).toBeHidden();
  await expect(
    fieldMenu.locator("[data-field-action=delete-all]"),
  ).toBeHidden();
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
  await expect(fieldMenu.locator("[data-field-action=link]")).toBeHidden();
  await expect(fieldMenu.locator("[data-field-action=delete]")).toBeHidden();
  await page.keyboard.press("ArrowUp");
  await expect(
    fieldMenu.locator("[data-field-action=delete-all]"),
  ).toBeFocused();
  await fieldMenu.locator("[data-field-action=move]").press("ArrowDown");
  await expect(fieldMenu.locator("[data-field-action=unlink]")).toBeFocused();
  await page.keyboard.press("Enter");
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
  const clear = page.locator("#clear-dialog");
  await expectModal(clear);
  await expect(clear).not.toContainText("cannot be undone");
  await button("Clear fields and keep sub-stashes").click();
  await expect(page.locator(".stash-key")).toHaveCount(0);
  await expect(page.locator(".sub-section")).toHaveCount(2);
  await page
    .locator(".toast")
    .filter({ hasText: "Cleared" })
    .getByText("Undo")
    .click();
  await expect(vpn.locator(".stash-value")).toHaveText("corrected");
  await page.locator(".stash-header .stash-menu-toggle").click();
  await page.locator(".stash-header [id^=clear-]").click();
  await expectModal(clear);
  await button("Clear fields and sub-stashes").click();
  await expect(page.locator(".sub-section")).toHaveCount(0);
  await expect(page.locator(".stash-key")).toHaveCount(0);
});

test("actions match the stash menu and keep keyboard navigation after resize", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  await fixture.capture("host.name");
  const { state } = await fixture.capture("user.name");
  const stash = state.stashes[0];
  await fixture.send({
    type: "stash-section",
    id: stash.id,
    noteVersion: 0,
    section: {
      action: "create",
      name: "Web",
      seq: 1,
      revision: stash.evidenceRevision,
    },
  });
  const page = await fixture.open();
  const header = page.locator(".stash-header");
  const menu = page.locator(".action-menu:popover-open");
  const actions = menu.getByRole("button");
  const style = (button: HTMLElement) => {
    const css = getComputedStyle(button);
    const icon = button.querySelector("svg.symbolic")?.getBoundingClientRect();
    return {
      font: css.fontSize,
      weight: css.fontWeight,
      gap: css.gap,
      padding: css.padding,
      color: css.color,
      icon: icon && [icon.width, icon.height],
    };
  };
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 380, height: 900 });
    const toggle = header.locator(".stash-menu-toggle");
    await toggle.press("Enter");
    const regular = await header
      .locator(".stash-menu button")
      .first()
      .evaluate(style);
    const danger = await header.locator(".stash-delete").evaluate(style);
    for (const reference of [regular, danger]) {
      expect(reference.icon?.[0]).toBeGreaterThan(0);
      expect(reference.icon?.[1]).toBeGreaterThan(0);
    }
    expect(danger.color).not.toBe(regular.color);
    await toggle.press("Escape");
    for (const trigger of [
      page.locator("#application-menu"),
      page.getByRole("button", { name: "Captured fields actions" }),
      page.locator(".sub-section .section-actions"),
      page.locator(".parent-section .section-actions"),
      page.locator(".sub-section .pair-more"),
    ]) {
      await trigger.press("Enter");
      await expect(actions.first()).toBeFocused();
      await expect(menu.locator("hr").first()).toBeVisible();
      for (const action of await actions.all()) {
        const label = (await action.innerText()).trim();
        expect(await action.evaluate(style), label).toEqual(
          label.startsWith("Delete ") ? danger : regular,
        );
      }
      await page.setViewportSize({ width: sidebarWidth, height: 640 });
      await expect(menu).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("ArrowUp");
      await expect(actions.last()).toBeFocused();
      await expect(actions.last()).toBeInViewport({ ratio: 1 });
      await expect(actions.last()).toHaveCSS("outline-style", "solid");
      await page.keyboard.press("ArrowDown");
      await expect(actions.first()).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await page.setViewportSize({ width: 380, height: 900 });
    }
  }
});

test("moves accept a section's middle rows", async ({ context }) => {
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

test("field details separate shared sources and disclose each full URL by keyboard", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const root =
    "https://siem.example.org/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  await fixture.send({ type: "stash-create", creationUrl: root });
  const ids = ["fa12be08".repeat(8), "7b2c3d9a".repeat(8)];
  const index = ".alerts-security.alerts-default";
  const urls = ids.map(
    (id) =>
      root +
      "/?tabId=attachments&flyoutV2=" +
      encodeURIComponent(
        `!((documentId:${id},indexName:${index},kind:document))`,
      ),
  );
  for (const [i, id] of ids.entries()) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key: "event.dataset",
        value: "sample_web_logs",
        pageTitle: "Case 42 - Cases - Security - Elastic",
        sourceUrl: urls[i],
        source: { id, index, rule: "Test Alert", detail: true },
      },
    });
  }
  const page = await fixture.open(940);
  await page.setViewportSize({ width: 380, height: 940 });
  const show = async () => {
    await page.locator(".stash-key").first().press("Shift+F10");
    await page
      .locator("#pair-actions")
      .getByText("Field details")
      .press("Enter");
  };
  await show();
  const dialog = page.getByRole("dialog", { name: "Field details" });
  const close = dialog.getByRole("button", { name: "Close" });
  const records = dialog.locator(".field-source");
  await expect(dialog.locator(".field-summary")).toContainText("event.dataset");
  await expect(dialog.locator(".field-summary")).toContainText(
    "sample_web_logs",
  );
  await expect(dialog.locator(".shared-label")).toHaveText("Shared");
  await expect(dialog.locator(".field-sections li")).toHaveText(
    ids.map((id) => "Test Alert · " + id.slice(0, 8)),
  );
  await expect(records).toHaveCount(2);
  for (const [i, id] of ids.entries()) {
    const source = records.nth(i);
    await expect(source.locator("time")).toBeVisible();
    await expect(source.locator("dt")).toHaveText([
      "Captured",
      "Method",
      "Alert name",
      "Alert ID",
    ]);
    await expect(source.locator("summary")).toHaveText("Source URL");
    await expect(source.getByText("Test Alert", { exact: true })).toBeVisible();
    await expect(source.getByText(id, { exact: true })).toBeVisible();
    await expect(source.getByText("Text selection")).toBeVisible();
    await expect(source.getByText(urls[i], { exact: true })).toBeHidden();
  }
  const firstUrl = records.first().getByText(urls[0], { exact: true });
  const lastUrl = records.last().getByText(urls[1], { exact: true });
  await records.first().locator("summary").press("Enter");
  await expect(firstUrl).toBeVisible();
  await expect(lastUrl).toBeHidden();
  await records.last().locator("summary").press("Space");
  await expect(lastUrl).toBeVisible();
  await expect(firstUrl).toBeVisible();
  for (const width of [380, 196]) {
    await page.emulateMedia({ colorScheme: width === 196 ? "dark" : "light" });
    await page.setViewportSize({ width, height: 480 });
    await lastUrl.scrollIntoViewIfNeeded();
    const ink = width === 196 ? "rgb(234, 246, 240)" : "rgb(24, 45, 38)";
    await expect(dialog.locator(".field-summary code")).toHaveCSS("color", ink);
    await expect(records.first().locator("code")).toHaveCSS("color", ink);
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect(close).toHaveClass(/primary/);
    await expect(close).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(
      await dialog
        .locator(".field-details-body")
        .evaluate(
          (body) =>
            body.scrollHeight > body.clientHeight &&
            body.scrollWidth <= body.clientWidth,
        ),
    ).toBe(true);
  }
  await records.last().locator("summary").press("Enter");
  await expect(lastUrl).toBeHidden();
  await expect(firstUrl).toBeVisible();
  await close.press("Enter");
  await expect(dialog).toBeHidden();
  await show();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("naming controls stay visible for create, rename and create during a move", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  await fixture.capture("source.ip");
  const page = await fixture.open();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("textbox", { name: "Sub-stash name" });
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  const checkForm = async (label: string, value: string) => {
    const primary = dialog.getByRole("button", { name: label, exact: true });
    await expect(input).toBeFocused();
    await input.fill(value);
    await expect(primary).toBeEnabled();
    await expect(primary).toHaveClass(/primary/);
    await expect(cancel).not.toHaveClass(/primary/);
    for (const element of [input, primary, cancel])
      await expect(element).toBeInViewport({ ratio: 1 });
    expect(
      await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
  };
  const create = page.getByRole("button", {
    name: "New sub-stash",
    exact: true,
  });
  await page.setViewportSize({ width: 380, height: 640 });
  await create.press("Enter");
  await checkForm("Create", "VPN baseline");
  await cancel.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".section-toggle")).toHaveCount(0);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 196, height: 480 });
  await create.press("Enter");
  await checkForm("Create", "Web");
  await input.press("Enter");
  const web = page.locator(".sub-section").filter({ hasText: "Web" });
  await web.locator(".section-actions").press("Enter");
  await page.getByRole("button", { name: "Rename sub-stash" }).press("Enter");
  await expect(input).toHaveValue("Web");
  await checkForm("Save edit", "Gateway");
  await input.press("Enter");
  await expect(web).toHaveCount(0);
  await page.locator(".stash-key").press("Shift+F10");
  await page.locator("#pair-actions").getByText("Move to…").press("Enter");
  await dialog.getByText("New sub-stash…").press("Enter");
  await checkForm("Create and move", "Remote");
  await input.press("Enter");
  await expect(
    page
      .locator(".sub-section")
      .filter({ hasText: "Remote" })
      .locator(".stash-key"),
  ).toHaveText("source.ip");
});
