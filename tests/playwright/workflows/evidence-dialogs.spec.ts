// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type BrowserContext } from "@playwright/test";
import { sidebarFixture, sidebarWidth } from "./sidebar-fixture";

async function openAlerts(context: BrowserContext) {
  const fixture = await sidebarFixture(context);
  const url =
    "https://siem.example.org/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  await fixture.send({ type: "stash-create", creationUrl: url });
  const shared = { "event.dataset": "sample_web_logs", "event.kind": "signal" };
  for (const [prefix, fields] of [
    [
      "fa12be08",
      {
        "geo.dest": "CN",
        "user.name": "a.chen",
        "source.ip": "203.0.113.17",
        "event.action": "login",
        ...shared,
      },
    ],
    ["7b2c3d9a", { "geo.dest": "DE", ...shared }],
  ] as const) {
    for (const [key, value] of Object.entries(fields)) {
      await fixture.send({
        type: "stash-append",
        draft: {
          key,
          value,
          sourceUrl: url,
          pageTitle: "Case 42",
          source: { id: prefix.repeat(8), rule: "Test Alert" },
        },
      });
    }
  }
  const page = await fixture.open(900);
  await page.setViewportSize({ width: 416, height: 900 });
  return page;
}

test("deletion distinguishes keeping and deleting exclusive fields and preserves shared evidence", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const page = await openAlerts(context);
  const named = page.locator(".sub-section");
  const dialog = page.getByRole("dialog", { name: "Delete sub-stash" });
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  const move = dialog.getByRole("button", { name: "Move fields to parent" });
  const remove = dialog.getByRole("button", { name: "Delete fields" });
  const show = async () => {
    await named.first().locator(".section-actions").press("Enter");
    await page
      .getByRole("button", { name: "Delete sub-stash", exact: true })
      .press("Enter");
    await expect(cancel).toBeFocused();
  };
  await show();
  await expect(dialog).toContainText("Test Alert · fa12be08");
  await expect(dialog).toContainText("Exclusive fields: 4");
  await expect(dialog).toContainText("Shared fields kept in other sections: 2");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(named).toHaveCount(2);
  await show();
  for (const width of [416, sidebarWidth]) {
    await page.emulateMedia({
      colorScheme: width === sidebarWidth ? "dark" : "light",
    });
    await page.setViewportSize({ width, height: 480 });
    for (const button of [move, remove, cancel]) {
      await expect(button).toBeInViewport({ ratio: 1 });
      await expect(button).toHaveCSS("border-top-width", "1px");
    }
    const safeStyle = (button: HTMLElement) => {
      const css = getComputedStyle(button);
      return [
        css.backgroundColor,
        css.borderTopColor,
        css.color,
        css.fontWeight,
        css.padding,
      ];
    };
    expect(await move.evaluate(safeStyle)).toEqual(
      await cancel.evaluate(safeStyle),
    );
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(move).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(remove).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(remove).toHaveClass(/destructive-action/);
    await expect(remove).toHaveCSS("background-color", "rgb(165, 29, 45)");
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  }
  await remove.press("Enter");
  await expect(named).toHaveCount(1);
  await expect(page.locator(".stash-value")).toHaveText([
    "sample_web_logs",
    "signal",
    "DE",
  ]);
  await page.locator(".toast").getByText("Undo").click();
  await expect(named).toHaveCount(2);
  await expect(named.locator(".shared-label")).toHaveCount(4);
  await expect(named.first().locator(".stash-key")).toHaveCount(6);
});

test("evidence choices identify the field and show keyboard-accessible destinations", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const page = await openAlerts(context);
  const first = page.locator(".sub-section").first();
  const menu = page.locator("#pair-actions");
  const dialog = page.locator("#section-dialog");
  for (const name of ["Move to…", "Link to…"]) {
    await first.locator(".stash-key").first().press("Shift+F10");
    await menu.getByText(name, { exact: true }).press("Enter");
    await expect(dialog.locator(".field-summary")).toContainText("geo.dest");
    const target = dialog.getByRole("button", {
      name: "Test Alert · 7b2c3d9a",
    });
    await expect(target.locator("svg")).toHaveCount(1);
    await target.press("Escape");
    await expect(dialog).toBeHidden();
  }
  const dataset = first
    .locator(".stash-key")
    .filter({ hasText: "event.dataset" });
  await dataset.press("Shift+F10");
  await menu.getByText("Unlink", { exact: true }).press("Enter");
  await first.locator(".edit-field").press("Escape");
  await dataset.press("Shift+F10");
  await menu.getByText("Link identical fields").press("Enter");
  const survivor = dialog.locator(".evidence-options button");
  await expect(survivor.locator("svg")).toHaveCount(1);
  await survivor.press("Enter");
  await expect(first.locator(".shared-label")).toHaveCount(2);
  await first.locator(".section-actions").press("Enter");
  await page
    .getByRole("button", { name: "Delete sub-stash", exact: true })
    .press("Enter");
  await dialog
    .getByRole("button", { name: "Move fields to parent" })
    .press("Enter");
  await expect(page.locator(".sub-section")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Captured fields actions" })
    .press("Enter");
  await page
    .getByRole("button", { name: "Restore deleted alert…" })
    .press("Enter");
  await expect(dialog.locator(".evidence-options button svg")).toHaveCount(1);
  await dialog.locator(".evidence-options button").press("Enter");
  await expect(dialog).toBeHidden();
});

test("long destination lists remain keyboard accessible at the minimum width", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  let snapshot = await fixture.capture("host.name");
  for (let i = 0; i < 10; i++) {
    const stash = snapshot.state.stashes[0];
    snapshot = await fixture.send({
      type: "stash-section",
      id: stash.id,
      noteVersion: 0,
      section: {
        action: "create",
        name: "Alert-" + i + "x".repeat(50),
        revision: stash.evidenceRevision,
      },
    });
  }
  const page = await fixture.open();
  await page.setViewportSize({ width: sidebarWidth, height: 480 });
  await page.locator(".stash-key").press("Shift+F10");
  await page.locator("#pair-actions").getByText("Link to…").press("Enter");
  const dialog = page.locator("#section-dialog");
  const last = dialog.getByRole("button", { name: /Alert-9/ });
  await last.focus();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.keyboard.press("Enter");
  await expect(
    page.locator(".sub-section").last().locator(".stash-key"),
  ).toHaveText("host.name");
});
