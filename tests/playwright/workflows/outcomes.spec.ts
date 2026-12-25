// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { readFile } from "node:fs/promises";
import { expect, test } from "./coverage-fixture";
import { observeClipboard, sidebarFixture } from "./sidebar-fixture";

test("bookmark and report workflows persist in the active stash without enabling sites", async ({
  context,
}) => {
  test.setTimeout(120_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await context.addInitScript(() => {
    const browser = Reflect.get(globalThis, "browser");
    const saved = () => JSON.parse(localStorage.getItem("saved") ?? "{}");
    const tab = {
      title: "Incident timeline",
      url: "https://outside.test/incident",
    };
    const listeners = new Set<(data: object, area: string) => void>();
    browser.storage.onChanged = {
      addListener: (listener: (data: object, area: string) => void) =>
        listeners.add(listener),
      removeListener: (listener: (data: object, area: string) => void) =>
        listeners.delete(listener),
    };
    browser.storage.local = {
      get: async () => saved(),
      set: async (data: object) => {
        localStorage.setItem("saved", JSON.stringify({ ...saved(), ...data }));
        listeners.forEach((listener) => listener(data, "local"));
      },
    };
    browser.windows = { getCurrent: async () => ({ id: 1 }) };
    browser.tabs = {
      query: async () => [tab],
      create: async (data: object) =>
        sessionStorage.setItem("opened", JSON.stringify(data)),
    };
    const send = browser.runtime.sendMessage;
    browser.runtime.sendMessage = (data: { type: string }) =>
      [
        "stash-read",
        "activation-list",
        "stash-note",
        "stash-bookmarks",
      ].includes(data.type)
        ? send(data)
        : null;
  });
  const url = "https://siem.example.org/incident";
  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: url,
  });
  const id = state.activeId;
  for (const [key, value] of [
    ["user.name", "analyst"],
    ["timestamp", "09:13"],
    ["timestamp", "09:15"],
  ]) {
    await fixture.send({
      type: "stash-append",
      draft: { key: key!, value: value!, sourceUrl: url, pageTitle: "Lab" },
    });
  }
  await fixture.send({
    type: "stash-note",
    id,
    noteVersion: 0,
    notes: { source: "Reviewed", references: [] },
  });
  const read = async () =>
    (await fixture.send({ type: "stash-read" })).state.stashes.find(
      (s) => s.id === id,
    )!;
  const page = await fixture.open(830);
  page.setDefaultTimeout(7500);
  const links = page.locator(".bookmark-panel");
  await expect(links.getByText("Current tab")).toBeEnabled();
  await links.locator("summary").press("Enter");
  await links.getByText("Current tab").click();
  const name = links.getByLabel("Name (optional)");
  await expect(name).toHaveValue("Incident timeline");
  await links.getByText("Save bookmark").click();
  await links.getByText("Ask for a name").uncheck();
  await links.getByText("Enter URL").click();
  await expect(name).toHaveCount(0);
  await links.getByLabel("URL").fill("https://outside.test/incident");
  await links.getByText("Save bookmark").click();
  await expect(links.getByRole("alert")).toContainText("already bookmarked");
  await links.getByLabel("URL").fill("https://reports.test/jan");
  await links.getByText("Save bookmark").click();
  await links
    .getByRole("button", { name: "Rename bookmark https://reports.test/jan" })
    .click();
  await name.fill("Analyst report");
  await links.getByText("Save bookmark").click();
  await links
    .getByRole("button", { name: "Move up Analyst report" })
    .press("Enter");
  await expect(links.locator("li").first()).toContainText("Analyst report");
  await links.getByText("Analyst report", { exact: false }).first().click();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.opened))).toEqual({
    active: true,
    url: "https://reports.test/jan",
    windowId: 1,
  });
  expect((await read()).bookmarks[0].name).toBe("Analyst report");
  const reports = page.locator(".outcome-panel");
  await reports.locator(":scope > summary").press("Enter");
  await reports.getByText("New outcome").click();
  await reports.getByLabel("Template name").fill("Incident summary");
  const body = "## {{user.name}} · {{timestamp#1}}\n{{notes}}\n{{bookmarks}}";
  await reports.getByLabel("Markdown source").fill(body);
  await reports.getByText("Save template").click();
  await expect(reports.getByRole("alert")).toHaveCount(0);
  await reports.getByRole("button", { name: "Copy Incident summary" }).click();
  await expect
    .poll(() => copies[0])
    .toBe(
      "## analyst · 09:13\nReviewed\n- [Analyst report](<https://reports.test/jan>)\n" +
        "- [Incident timeline](<https://outside.test/incident>)",
    );
  expect((await read()).notes?.source).toBe("Reviewed");
  for (const width of [380, 940, 196]) {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ colorScheme: width === 196 ? "dark" : "light" });
    for (const panel of [links, reports]) {
      expect(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    }
  }
  const insert = reports.getByText("Insert into notes");
  await insert.click();
  await reports.getByText("Cancel").click();
  expect((await read()).notes?.source).toBe("Reviewed");
  await insert.click();
  await reports.getByText("Append").click();
  await expect
    .poll(async () => (await read()).notes?.source)
    .toBe(
      "Reviewed\n\n## {{user.name#1}} · {{timestamp#2}}\nReviewed\n{{bookmarks}}",
    );
  await insert.click();
  await reports.getByText("Overwrite").click();
  await expect.poll(async () => (await read()).notes?.source).toMatch(/^## /);
  await page.locator("#application-menu").click();
  await page.locator("#manage-outcomes").click();
  await expect(page.locator("main")).toHaveAttribute("data-view", "outcomes");
  await reports.getByRole("checkbox").check();
  const download = page.waitForEvent("download");
  await reports.getByText("Export selected").click();
  const file = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(file.templates).toEqual([
    { name: "Incident summary", body, groups: [] },
  ]);
  await reports.locator("#outcome-file").setInputFiles({
    name: "future.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...file, schemaVersion: 2 })),
  });
  await expect(reports.getByRole("alert")).toContainText(
    "newer template schema",
  );
  file.templates[0].body = "Follow-up {{stash.url}}";
  await reports.locator("#outcome-file").setInputFiles({
    name: "reports.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(file)),
  });
  const confirm = reports.getByText("Confirm import");
  await expect(confirm).toBeDisabled();
  await reports.getByLabel("Resolve conflict").selectOption("Rename");
  await reports.getByLabel("Template name").fill("Follow-up");
  await confirm.click();
  await expect(reports.getByText("Follow-up", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.saved).siteActivation),
  ).toBeUndefined();
});
