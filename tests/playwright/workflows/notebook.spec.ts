// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { observeClipboard, sidebarFixture } from "./sidebar-fixture";

test("notebook binds picker, typed values and undo to original sequences across deletion and restart", async ({
  context,
}) => {
  test.setTimeout(120_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  for (const [key, value] of [
    ["user.name", "analyst"],
    ["host.name", "server-02"],
    ["host.name", "server-03"],
  ] as const) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: "https://fixture.test/",
        pageTitle: "Fixture",
      },
    });
  }
  const page = await fixture.open(850);
  const notes = page.locator(".notebook-panel");
  const field = notes.locator("#notebook");
  const title = notes.getByRole("button", { name: "Notes", exact: true });
  page.setDefaultTimeout(15000);
  await expect(title).toHaveAttribute("aria-expanded", "true");
  await title.press("Enter");
  await expect(field).toBeHidden();
  await expect(notes.getByRole("button")).toHaveCount(1);
  await title.press("Space");
  await field.fill("# Triage\nHost {{hos");
  await notes.getByRole("button", { name: "2. host.name = server-02" }).click();
  const base = "# Triage\nHost {{host.name#2}}";
  await expect(field).toHaveValue(base);
  await field.pressSequentially(" contacted server-03 ");
  const typed = base + " contacted {{host.name#3}} ";
  await expect(field).toHaveValue(typed);
  await field.press("Control+z");
  await expect(field).toHaveValue(base + " contacted server-03 ");
  await field.press("Control+y");
  await expect(field).toHaveValue(typed);
  await field.press("End");
  await field.pressSequentially("during triage.");
  await page.setViewportSize({ width: 380, height: 920 });
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await field.press("Enter");
  await field.pressSequentially("Source: ");
  await notes.getByRole("button", { name: "Insert a captured value" }).click();
  await notes.getByRole("button", { name: "2. host.name = server-02" }).click();
  await field.pressSequentially(" **isolated** <img>");
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await page.setViewportSize({ width: 196, height: 850 });
  await page.emulateMedia({ colorScheme: "dark" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await notes.getByRole("button", { name: "Preview" }).click();
  await expect(notes.locator("h3")).toHaveText("Triage");
  await expect(notes.locator("strong")).toHaveText("isolated");
  await expect(notes.locator("img")).toHaveCount(0);
  await notes.getByRole("button", { name: "Copy Markdown" }).click();
  await expect
    .poll(() => copies.at(-1))
    .toBe(
      "# Triage\nHost server-02 contacted server-03 during triage.\nSource: server-02 **isolated** <img>",
    );
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await page.reload();
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(
    typed + "during triage.\nSource: {{host.name#2}} **isolated** <img>",
  );
  const rows = page.locator(".stash-pairs li");
  await rows.first().press("Delete");
  await expect(field).toHaveValue(/Host \{\{host.name#1\}\}/u);
  await rows.first().press("Delete");
  await expect(page.locator("#note-warning")).toBeVisible();
  await page.locator("#cancel-referenced").click();
  await expect(rows).toHaveCount(2);
  await rows.first().press("Delete");
  await page.locator("#remove-referenced").click();
  await expect(rows).toHaveCount(1);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeDisabled();
  await page
    .locator(".undo-toast")
    .filter({ hasText: "Deleted host.name:" })
    .getByRole("button", { name: "Undo", exact: true })
    .press("Enter");
  await expect(rows).toHaveCount(2);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeEnabled();
  await page.locator(".stash-header .stash-menu-toggle").click();
  await page.locator(".stash-clear").press("Enter");
  const confirm = page.locator(".clear-confirmation");
  await expect(confirm.getByText(/notes refer/u)).toBeVisible();
  await confirm.getByRole("button", { name: "Clear all pairs" }).click();
  await expect(rows).toHaveCount(0);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeDisabled();
});

test("Notes keeps header actions beside the disclosure and fits short workspaces", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  for (const [key, value] of [
    ["source.ip", "192.0.2.42"],
    ["host.name", "web-01"],
  ]) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: "https://fixture.test/",
        pageTitle: "Fixture",
      },
    });
  }
  const page = await fixture.open();
  const notes = page.locator(".notebook-panel");
  const field = notes.getByLabel("Markdown notes");
  await expect(field).toBeVisible();
  await expect(
    page.locator(".outcome-panel + .notebook-panel + .bookmark-panel"),
  ).toBeVisible();
  const preview = notes.getByRole("button", { name: "Preview" });
  const copy = notes.getByRole("button", { name: "Copy Markdown" });
  await expect(copy).toBeDisabled();
  for (const [width, height, colorScheme] of [
    [196, 340, "dark"],
    [320, 660, "light"],
    [900, 530, "dark"],
  ] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height });
    await preview.scrollIntoViewIfNeeded();
    const [toggle, eye, clipboard] = await notes
      .locator(".note-header button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().toJSON()),
      );
    expect(toggle.right).toBeLessThanOrEqual(eye.left);
    expect(eye.right).toBeLessThanOrEqual(clipboard.left);
    expect(Math.abs(toggle.y - eye.y)).toBeLessThan(2);
    expect(Math.abs(clipboard.y - eye.y)).toBeLessThan(2);
    expect(clipboard.width).toBeGreaterThanOrEqual(24);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect(
      await page
        .locator("main.activation")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    const order = await page
      .locator(".outcome-panel, .notebook-panel, .bookmark-panel")
      .evaluateAll((panels) =>
        panels.map((panel) => panel.getBoundingClientRect().toJSON()),
      );
    expect(order[0].bottom).toBeLessThanOrEqual(order[1].top);
    expect(order[1].bottom).toBeLessThanOrEqual(order[2].top);
    await preview.press("Enter");
    await notes.getByRole("button", { name: "Edit notes" }).press("Enter");
    await expect(field).toBeVisible();
  }
});
