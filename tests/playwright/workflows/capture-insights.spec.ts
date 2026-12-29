// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { sidebarFixture } from "./sidebar-fixture";
import { preferences, expectModal } from "./preferences";

test("inspect and delete local counts and configure alert grouping", async ({
  context,
}) => {
  test.setTimeout(90_000);
  const fixture = await sidebarFixture(
    context,
    [],
    [{ id: "g", pattern: "alerts.example", alias: "Operations" }],
  );
  const sourceUrl = "https://alerts.example/cases/42";
  await fixture.send({
    type: "stash-create",
    creationUrl: sourceUrl,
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
  await expect(sidebar.locator(".alert-names")).toHaveCount(0);
  await preferences(sidebar, "groups");
  await expect(sidebar.locator(".capture-dashboard")).toBeHidden();
  await preferences(sidebar, "assistance");
  await expect(sidebar.locator(".group-settings")).toBeHidden();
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
  await expect(dashboard.getByLabel("Group automatic captures")).toBeChecked();
  const manualGrouping = dashboard.getByLabel("Group manual captures");
  await expect(manualGrouping).toBeChecked();
  await manualGrouping.uncheck();
  const excluded = dashboard.getByRole("textbox", { name: /Never recommend/ });
  await excluded.fill("message");
  await excluded.press("Enter");
  await excluded.fill("message");
  await expect(
    dashboard.getByText("This name is already in the list."),
  ).toBeVisible();
  await excluded.fill("");
  await dashboard.getByRole("button", { name: "Remove message" }).click();
  await expect(excluded).toBeFocused();
  const always = dashboard.getByRole("textbox", { name: "Always highlight" });
  await always.fill("host.name");
  await always.press("Enter");
  const auto = dashboard.getByRole("textbox", { name: /Always capture when/ });
  await auto.fill("source.ip");
  await auto.press("Enter");
  await dashboard.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    sidebar.locator(".toast").filter({ hasText: "Capture settings updated" }),
  ).toBeVisible();
  expect(
    await dashboard.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await sidebar.setViewportSize({ width: 405, height: 1150 });
  const restored = await fixture.open();
  await preferences(restored, "assistance");
  await expect(restored.getByLabel("Group manual captures")).not.toBeChecked();
  await expect(restored.getByLabel("Group automatic captures")).toBeChecked();
  await expect(restored.locator(".capture-rules li")).toHaveText([
    "host.name",
    "source.ip",
  ]);
  await restored.close();
  await sidebar.bringToFront();
  await dashboard.getByRole("searchbox").fill("source.ip");
  await expect(dashboard.locator(".usage-day")).toHaveCount(1);
  const remove = dashboard.getByRole("button", { name: /Delete count/ });
  await remove.click();
  const entry = dashboard.locator("#history-delete-dialog");
  await expectModal(entry);
  await expect(entry).toContainText("source.ip");
  await sidebar.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await remove.click();
  await entry.locator(".destructive-action").click();
  await expect(dashboard.locator(".usage-day")).toHaveCount(0);
  await dashboard.getByRole("searchbox").fill("");
  await expect(dashboard.locator(".usage-day")).toHaveCount(1);
  const reset = dashboard.getByRole("button", { name: "Reset all counts" });
  await reset.press("Enter");
  const prompt = dashboard.getByRole("dialog", {
    name: "Delete all usage counts for every group?",
  });
  const cancel = prompt.getByRole("button", { name: "Cancel" });
  await expectModal(prompt);
  await sidebar.setViewportSize({ width: 196, height: 840 });
  await sidebar.emulateMedia({ colorScheme: "dark" });
  expect(await prompt.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await cancel.press("Escape");
  await expect(reset).toBeFocused();
  await expect(dashboard.locator(".usage-day")).toHaveCount(1);
  await reset.press("Enter");
  await cancel.press("Enter");
  await expect(reset).toBeFocused();
  await reset.press("Enter");
  await prompt.getByRole("button", { name: "Reset all counts" }).press("Enter");
  await expect(dashboard.locator(".usage-day")).toHaveCount(0);
  await expect(dashboard.getByRole("searchbox")).toBeFocused();
});
