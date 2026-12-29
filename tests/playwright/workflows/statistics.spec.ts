// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { sidebarFixture } from "./sidebar-fixture";
import { expectModal, expectFileActions, preferences } from "./preferences";

test("statistics transfer replaces all groups only after a current review", async ({
  context,
}) => {
  test.setTimeout(120_000);
  const group = "477f8fa6-34e9-4c1a-8747-aa31d11a0011";
  const sourceUrl = "https://alerts.example/cases/42";
  const fixture = await sidebarFixture(
    context,
    [],
    [{ id: group, pattern: "alerts.example", alias: "Operations" }],
  );
  await fixture.send({ type: "stash-create", creationUrl: sourceUrl });
  const capture = (key: string) =>
    fixture.send({
      type: "stash-append",
      insight: { action: "capture", group },
      draft: {
        key,
        value: "private-value",
        sourceUrl,
        pageTitle: "Private title",
      },
    });
  await capture("host.name");
  const page = await fixture.open(900);
  await preferences(page, "assistance");
  const dashboard = page.locator(".capture-dashboard");
  await dashboard.locator("summary").press("Enter");
  await expect(
    dashboard.getByLabel("Collect field and query counts"),
  ).toBeChecked();
  const panel = dashboard.locator(".statistics-transfer");
  await expectFileActions(panel, "Import statistics");
  const download = async () => {
    const pending = page.waitForEvent("download");
    await panel.getByText("Export statistics").press("Enter");
    return JSON.parse(await readFile(await (await pending).path(), "utf8"));
  };
  const file = await download();
  expect(file).toMatchObject({
    documentType: "socstash-statistics",
    schemaVersion: 1,
    counts: [{ group, key: "host.name", total: 1 }],
  });
  expect(JSON.stringify(file)).not.toMatch(
    /Operations|private-value|Private title|alerts\.example/,
  );
  const review = (data: unknown) =>
    panel.locator("input[type=file]").setInputFiles({
      name: "counts.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await review({ ...file, schemaVersion: 2 });
  await expect(panel.getByRole("alert")).toContainText("Newer file version");
  await review({ ...file, counts: [file.counts[0], file.counts[0]] });
  await expect(panel.getByRole("alert")).toContainText(
    "valid SOCStash statistics",
  );
  const apply = panel.getByText("Apply statistics");
  const consent = panel.getByRole("checkbox");
  await review({ ...file, counts: [] });
  const dialog = panel.getByRole("dialog", { name: "Review changes" });
  await expectModal(dialog);
  await expect(apply).toBeDisabled();
  await expect(panel).toContainText("clears all saved statistics");
  await panel.getByText("Cancel").press("Enter");
  expect(await download()).toEqual(file);
  await capture("user.name");
  await review(file);
  await expect(panel).toContainText("Saved daily rows · 2");
  await expect(apply).toBeDisabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await consent.press("Space");
  await capture("client.ip");
  await apply.press("Enter");
  await expect(dialog).toContainText("Review again");
  await expect(panel).toContainText("Saved daily rows · 3");
  await expect(apply).toBeDisabled();
  await consent.check();
  await apply.click();
  await expect(apply).toBeHidden();
  expect(await download()).toEqual(file);
  await dashboard.getByLabel("Collect field and query counts").uncheck();
  await expect(
    dashboard.getByLabel("Collect field and query counts"),
  ).not.toBeChecked();
  await review({ ...file, counts: [] });
  await consent.check();
  await apply.click();
  await expect(apply).toBeHidden();
  expect((await download()).counts).toEqual([]);
  await expect(
    dashboard.getByLabel("Collect field and query counts"),
  ).not.toBeChecked();
  await expect(dashboard.locator(".usage-day")).toHaveCount(0);
});
