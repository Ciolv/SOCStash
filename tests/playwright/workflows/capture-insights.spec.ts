// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { sidebarFixture } from "./sidebar-fixture";
import { preferences } from "./preferences";

test("inspect and delete local counts and edit the active alert list", async ({
  context,
}) => {
  test.setTimeout(90_000);
  const fixture = await sidebarFixture(
    context,
    [],
    [{ id: "g", pattern: "alerts.example", alias: "Operations" }],
  );
  const sourceUrl = "https://alerts.example/cases/42";
  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: sourceUrl,
  });
  await fixture.send({
    type: "stash-insights",
    id: state.activeId,
    insight: { action: "alerts", alerts: ["Unusual sign-in"] },
  });
  for (const [key, value] of [
    ["source.ip", "192.0.2.42"],
    ["host.name", "web-01"],
  ]) {
    await fixture.send({
      type: "stash-append",
      insight: { action: "capture", group: "g" },
      draft: { key, value, sourceUrl, pageTitle: "Fixture" },
    });
  }
  const sidebar = await fixture.open(900);
  const names = sidebar.locator(".alert-names");
  await expect(names.locator("summary")).toContainText("Alert names (1)");
  await expect(names.locator("textarea")).toBeHidden();
  await names.locator("summary").click();
  await expect(names.locator("textarea")).toHaveValue("Unusual sign-in");
  await names.locator("textarea").fill("Unusual sign-in\nAccess review");
  await names.getByRole("button", { name: "Save", exact: true }).click();
  await expect(names.locator("summary")).toContainText("Alert names (2)");
  await preferences(sidebar, "groups");
  const dashboard = sidebar.locator(".capture-dashboard");
  await expect(
    dashboard.getByRole("combobox", { name: "URL group" }),
  ).toHaveValue("g");
  await dashboard.locator("summary").click();
  await expect(dashboard.locator(".usage-day")).toHaveCount(2);
  await expect(dashboard).not.toContainText("192.0.2.42");
  await expect(
    dashboard.getByLabel("Automatically capture visible fields", {
      exact: false,
    }),
  ).toBeChecked();
  await dashboard.getByLabel("Always highlight").fill("host.name");
  await dashboard.getByLabel("Always capture when").fill("source.ip");
  await dashboard.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    sidebar.locator(".toast").filter({ hasText: "Capture settings updated" }),
  ).toBeVisible();
  expect(
    await dashboard.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await sidebar.setViewportSize({ width: 405, height: 1150 });
  await dashboard.getByRole("searchbox").fill("source.ip");
  await expect(dashboard.locator(".usage-day")).toHaveCount(1);
  await dashboard.getByRole("button", { name: /Delete count/ }).click();
  await expect(dashboard.locator(".usage-day")).toHaveCount(0);
  await dashboard.getByRole("searchbox").fill("");
  await expect(dashboard.locator(".usage-day")).toHaveCount(1);
  await dashboard.getByRole("button", { name: "Reset all counts" }).click();
  await expect(dashboard).toContainText(
    "Delete all usage counts for every group?",
  );
  await dashboard.getByRole("button", { name: "Reset all counts" }).click();
  await expect(dashboard.locator(".usage-day")).toHaveCount(0);
});
