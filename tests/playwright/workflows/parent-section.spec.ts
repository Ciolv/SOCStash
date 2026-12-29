// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type Page } from "@playwright/test";
import { observeClipboard, sidebarFixture } from "./sidebar-fixture";
import { openStashSidebar } from "./stash-sidebar";

async function checkAlignment(page: Page, count: number) {
  const headings = page.locator(".evidence .section-heading");
  await expect(headings).toHaveCount(count);
  const metrics = await headings.evaluateAll((items) =>
    items.map((heading) => {
      const button = heading.querySelector(".section-toggle")!;
      const label = button.querySelector("bdi")!;
      const grip = heading.querySelector(".section-grip");
      const chevron = button.querySelector("svg")!.getBoundingClientRect();
      return {
        label: label.getBoundingClientRect().left,
        menu: heading.querySelector(".section-actions")!.getBoundingClientRect()
          .left,
        size:
          parseFloat(getComputedStyle(label).fontSize) /
          parseFloat(getComputedStyle(document.documentElement).fontSize),
        gap: grip ? chevron.left - grip.getBoundingClientRect().right : null,
      };
    }),
  );
  for (const [index, item] of metrics.entries()) {
    expect(item.size).toBeCloseTo(0.825);
    expect(item.label).toBeCloseTo(metrics[0].label);
    expect(item.menu).toBeCloseTo(metrics[0].menu);
    if (count > 2 && index < count - 1) {
      // The old layout left 13px between the handle and chevron.
      expect(item.gap).toBeLessThan(13);
    } else expect(item.gap).toBeNull();
  }
}

test("Case level copy and confirmed deletion affect only unassigned evidence", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  const url =
    "https://siem.example.org/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: url,
  });
  const source = { id: "a".repeat(64), rule: "Test Alert" };
  for (const [key, value, alert] of [
    ["@timestamp", "Dec 24, 2026 @ 17:41:18.386", true],
    ["event.dataset", "sample_web_logs", true],
    ["geo.dest", "CN", true],
    ["user.name", "a.chen", false],
    ["source.ip", "203.0.113.17", false],
  ] as const) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: url,
        pageTitle: "Case 42",
        source: alert ? source : undefined,
      },
    });
  }
  const token = "{{user.name#4}}";
  await fixture.send({
    type: "stash-note",
    id: state.activeId,
    noteVersion: 0,
    notes: {
      source: token,
      references: [{ start: 0, length: token.length, seq: 4 }],
    },
  });
  const page = await fixture.open(900);
  await page.setViewportSize({ width: 480, height: 900 });
  const parent = page.locator(".parent-section");
  const toggle = parent.locator(".section-toggle");
  const named = page.locator(".sub-section");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(toggle).toContainText("Case level");
  await expect(parent.locator(".section-count")).toHaveText("2");
  await checkAlignment(page, 2);
  await toggle.press("Enter");
  await expect(parent.locator(".stash-key")).toHaveCount(0);
  await expect(named.locator(".stash-key")).toHaveCount(3);
  await openStashSidebar(page, "reload");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await button("Captured fields actions").click();
  await button("Collapse all").click();
  await expect(page.locator(".stash-key")).toHaveCount(0);
  await button("Captured fields actions").click();
  await button("Expand all").click();
  await expect(page.locator(".stash-key")).toHaveCount(5);
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const actions = parent.locator(".section-actions");
  await actions.press("Enter");
  const menu = parent.locator(".section-menu:visible");
  await expect(menu.getByRole("button")).toHaveText([
    "Copy fields",
    "Delete fields",
  ]);
  await expect(button("Copy fields")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => copies.at(-1))
    .toBe("user.name: a.chen\nsource.ip: 203.0.113.17");
  const dialog = page.locator("#section-dialog");
  for (const action of ["Cancel", "Delete fields"]) {
    await actions.click();
    await menu.getByText("Delete fields").click();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expect(
      dialog.getByRole("button", { name: "Delete fields" }),
    ).toHaveClass(/destructive-action/);
    await expect(dialog).toContainText("Case level");
    await expect(dialog).toContainText("2");
    await expect(dialog.getByRole("alert")).toContainText(
      "references in Notes",
    );
    await dialog.getByRole("button", { name: action, exact: true }).click();
    await expect(dialog).toBeHidden();
    if (action === "Cancel")
      await expect(parent.locator(".section-count")).toHaveText("2");
  }
  await expect(toggle).not.toBeVisible();
  await expect(named.locator(".stash-key")).toHaveText([
    "@timestamp",
    "event.dataset",
    "geo.dest",
  ]);
  await page
    .locator(".toast")
    .filter({ hasText: "Case level" })
    .getByText("Undo")
    .click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(parent.locator(".stash-key")).toHaveText([
    "user.name",
    "source.ip",
  ]);
});

test("Ungrouped aligns with reorderable sections and accepts drops when collapsed", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await fixture.capture("host.name");
  await fixture.capture("event.action");
  await fixture.capture("user.name");
  const page = await fixture.open(900);
  await expect(page.locator(".stash-key")).toHaveCount(3);
  await expect(page.locator(".section-heading")).toHaveCount(0);
  for (const name of ["Web", "LongInvestigationSectionNameForNarrowLayouts"]) {
    await page.getByRole("button", { name: "New sub-stash" }).click();
    const input = page.locator("#section-dialog input");
    await input.fill(name);
    await input.press("Enter");
    await expect(input).toBeHidden();
  }
  const parent = page.locator(".parent-section");
  const toggle = parent.locator(".section-toggle");
  await expect(toggle).toContainText("Ungrouped");
  await checkAlignment(page, 3);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await page.setViewportSize({ width: 480, height: 900 });
  await checkAlignment(page, 3);
  const web = page.locator(".sub-section").first();
  await parent
    .locator(".pair-grip")
    .first()
    .dragTo(web.locator(".section-toggle"));
  await expect(web.locator(".stash-key")).toHaveText("host.name");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await web.locator(".pair-grip").dragTo(toggle);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(parent.locator(".stash-key")).toHaveText([
    "host.name",
    "event.action",
    "user.name",
  ]);
});
