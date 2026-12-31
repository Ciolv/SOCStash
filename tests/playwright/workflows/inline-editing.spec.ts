// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import type { Locator } from "@playwright/test";
import { expect, test } from "./coverage-fixture";
import { sidebarFixture, sidebarWidth } from "./sidebar-fixture";

const timestamp = "Dec 24, 2026 @ 17:41:18.386";

function measure(row: Locator) {
  return row
    .locator(".pair-field, .pair-copy, .pair-more")
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const { x, y, width, height } = cell.getBoundingClientRect();
        return { x, y, width, height };
      }),
    );
}

async function expectInline(
  row: Locator,
  before: Awaited<ReturnType<typeof measure>>,
  column: number,
) {
  const after = await measure(row);
  expect(after).toHaveLength(before.length);
  for (const [index, cell] of before.entries()) {
    for (const edge of ["x", "y", "width", "height"] as const) {
      expect(
        Math.abs(after[index][edge] - cell[edge]),
        `cell ${index} ${edge}`,
      ).toBeLessThanOrEqual(1);
    }
  }
  const rects = await row
    .locator(".edit-field, .pair-edit-controls button")
    .evaluateAll((items) =>
      items.map((item) => {
        const { left, top, right, width, height } =
          item.getBoundingClientRect();
        return { left, top, right, width, height };
      }),
    );
  expect(rects).toHaveLength(3);
  const [input, save, cancel] = rects;
  expect(input.left).toBeGreaterThanOrEqual(before[column].x - 1);
  expect(input.right).toBeLessThanOrEqual(save.left + 1);
  expect(save.right).toBeLessThanOrEqual(cancel.left + 1);
  expect(cancel.right).toBeLessThanOrEqual(
    before[column].x + before[column].width + 1,
  );
  for (const button of [save, cancel]) {
    expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(24);
    const center = button.top + button.height / 2;
    expect(center).toBeGreaterThan(input.top);
    expect(center).toBeLessThan(input.top + input.height);
  }
}

test("key and value edits preserve the column, neighboring controls and following rows", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  for (const [key, value] of [
    ["@timestamp", timestamp],
    ["_version", "1"],
    ["event.dataset", "sample_web_logs"],
    ["event.kind", "signal"],
    ["geo.dest", "CN"],
  ]) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: "https://fixture.test/",
        pageTitle: "Alert",
      },
    });
  }
  const page = await fixture.open(900);
  const rows = page.locator(".pair-body");
  await expect(rows).toHaveCount(5);
  for (const width of [480, 450, 720, sidebarWidth]) {
    await page.emulateMedia({
      colorScheme: width === sidebarWidth ? "dark" : "light",
    });
    await page.setViewportSize({ width, height: 900 });
    for (const row of [rows.first(), rows.nth(1)]) {
      const before = await measure(row);
      if (width >= 480) expect(before[1].x).toBeGreaterThan(before[0].x);
      if (width === sidebarWidth)
        expect(before[1].y).toBeGreaterThan(before[0].y);
      const next = await rows.nth(2).boundingBox();
      for (const [column, field] of ["key", "value"].entries()) {
        const original = row.locator(`.stash-${field}`);
        const text = await original.innerText();
        await original.press("F2");
        const editor = row.locator(".edit-field");
        await expect(editor).toBeFocused();
        await expect(editor).toHaveValue(text);
        await expectInline(row, before, column);
        expect((await rows.nth(2).boundingBox())?.y).toBe(next?.y);
        await editor.fill("sample".repeat(30));
        await expectInline(row, before, column);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await row.getByRole("button", { name: "Cancel" }).click();
        await expect(original).toHaveText(text);
      }
    }
  }
});

test("compact actions save by pointer and keep invalid or duplicate drafts accessible", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await fixture.capture("host.name");
  await fixture.capture("user.name");
  const page = await fixture.open();
  const row = page.locator(".pair-body").first();
  const key = row.locator(".stash-key");
  const editor = row.locator(".edit-field");
  await key.press("F2");
  await editor.fill("");
  await editor.press("Tab");
  await expect(editor).toBeFocused();
  await expect(row.getByRole("alert")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);
  await editor.press("Escape");
  await expect(key).toHaveText("host.name");
  await page.setViewportSize({ width: 480, height: 640 });
  await key.press("F2");
  await editor.fill("user.name");
  await editor.press("Enter");
  const discard = row.getByRole("button", { name: "Discard change" });
  await expect(discard).toBeInViewport({ ratio: 1 });
  await discard.click();
  await expect(key).toHaveText("host.name");
  await key.press("F2");
  await editor.fill("host.id");
  await row.getByRole("button", { name: "Save edit" }).click();
  await expect(key).toHaveText("host.id");
  await row.locator(".stash-value").press("F2");
  await editor.fill("4321");
  await row.getByRole("button", { name: "Save edit" }).click();
  await expect(row.locator(".stash-value")).toHaveText("4321");
});
