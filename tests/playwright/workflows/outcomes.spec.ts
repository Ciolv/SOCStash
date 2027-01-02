// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expectModal } from "./preferences";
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
    const saved = () => ({
      socstashSettings: {
        version: 1,
        mode: "horizontal-tabs",
        groups: [
          { id: "siem", pattern: "siem.example.org", alias: "Operations" },
          { id: "other", pattern: "other.example" },
        ],
      },
      ...JSON.parse(localStorage.getItem("saved") ?? "{}"),
    });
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
    window.addEventListener("storage", (event) => {
      if (event.key === "saved" && event.newValue)
        listeners.forEach((listener) =>
          listener(JSON.parse(event.newValue!), "local"),
        );
    });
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
  await expect(links).toHaveCSS("border-top-style", "none");
  await expect(links.locator("fieldset")).toHaveCSS(
    "border-top-style",
    "solid",
  );
  await links.getByText("Current tab").click();
  const name = links.getByLabel("Name (optional)");
  await expect(name).toHaveValue("Incident timeline");
  await links.getByText("Save bookmark").click();
  await expect(links.getByRole("checkbox")).toHaveCount(0);
  const second = await fixture.open();
  const prompt = "Ask for a name when bookmarking";
  for (const view of [second, page]) {
    view.setDefaultTimeout(7500);
    await view.bringToFront();
    await view.locator("#application-menu").press("Enter");
    await view.locator("#preferences-open").press("Enter");
    await view.locator("[data-destination=bookmarks]").press("Enter");
    await expect(view.getByLabel(prompt)).toBeChecked();
  }
  await page.getByLabel(prompt).press("Space");
  await expect(second.getByLabel(prompt)).not.toBeChecked();
  await second.close();
  await page.locator("#workspace-back").press("Enter");
  await expect(page.getByLabel(prompt)).toBeHidden();
  const enterUrl = links.getByText("Enter URL");
  await expect(enterUrl).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await enterUrl.click();
  await links.getByLabel("URL").fill("https://discard.test/");
  await links.getByText("Cancel").press("Enter");
  await expect(links.locator("li")).toHaveCount(1);
  await enterUrl.click();
  await expect(name).toHaveCount(0);
  await links.getByLabel("URL").fill("https://outside.test/incident");
  await links.getByText("Save bookmark").click();
  await expect(links.getByRole("alert")).toContainText("already bookmarked");
  await links.getByLabel("URL").fill("https://reports.test/jan");
  await expect(links.getByRole("alert")).toHaveCount(0);
  await links.getByText("Save bookmark").click();
  await links
    .getByRole("button", { name: "Rename bookmark https://reports.test/jan" })
    .click();
  await expect(name).toBeFocused();
  await name.fill("Analyst report");
  const cancel = links.getByRole("button", { name: "Cancel" });
  await expect(links.locator("form .site-actions button")).toHaveText([
    "Save bookmark",
    "Cancel",
  ]);
  await expect(cancel).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await name.press("Enter");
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
  const remove = links.getByRole("button", {
    name: "Remove bookmark Analyst report",
  });
  await remove.click();
  const bookmark = page.locator("#bookmark-delete-dialog");
  await expectModal(bookmark);
  await expect(bookmark).toContainText("Analyst report");
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  expect((await read()).bookmarks[0].name).toBe("Analyst report");
  const reports = page.locator(".outcome-panel");
  await expect(reports.getByRole("heading")).toHaveText("Analysis templates");
  await expect(reports.getByText("New template")).toHaveCount(0);
  await expect(reports.locator("input[type=file]")).toHaveCount(0);
  await page.setViewportSize({ width: 424, height: 1100 });
  await page.locator("#application-menu").press("Enter");
  await expect(page.locator("#manage-templates")).toHaveText(
    "Manage query templates",
  );
  await expect(page.locator("#manage-outcomes")).toHaveText(
    "Manage analysis templates",
  );
  await page.locator("#manage-outcomes").press("Enter");
  const create = reports.getByText("New template");
  await expect(create.locator("svg")).toBeVisible();
  await create.press("Enter");
  await expect(reports.getByLabel("Template name")).toBeFocused();
  await reports.getByLabel("Template name").fill("Incident summary");
  const body = "## {{user.name}} · {{timestamp#1}}\n{{notes}}\n{{bookmarks}}";
  await reports.getByLabel("Markdown source").fill(body);
  await expect(reports.getByText("Captured fields")).toBeVisible();
  await reports.getByText("Special placeholders").press("Enter");
  await expect(reports.locator("code")).toHaveCount(8);
  await expect(
    reports.getByText("{{substash.names}}", { exact: true }),
  ).toBeVisible();
  await reports
    .getByLabel("Available to")
    .selectOption({ label: "Selected URL groups" });
  const addGroup = reports.getByLabel("Add URL group");
  await addGroup.focus();
  await addGroup.selectOption("siem.example.org");
  await expect(addGroup).toBeFocused();
  await expect(addGroup).toHaveValue("");
  await addGroup.selectOption("other.example");
  await reports
    .getByRole("button", { name: "Remove group other.example" })
    .click();
  await expect(addGroup).toBeFocused();
  await expect(
    reports.getByRole("button", { name: /Remove group Operations/ }),
  ).toBeVisible();
  await page.setViewportSize({ width: 196, height: 900 });
  expect(await reports.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(reports.locator("form .site-actions button")).toHaveText([
    "Save template",
    "Cancel",
  ]);
  await reports.getByText("Save template").click();
  await expect(reports.getByRole("alert")).toHaveCount(0);
  await expect(
    reports.getByRole("button", { name: "Edit template Incident summary" }),
  ).toBeVisible();
  await expect(reports.getByText("Export templates")).toBeDisabled();
  await page.locator("#workspace-back").click();
  const search = reports.getByRole("searchbox");
  await search.fill("missing");
  await expect(reports.getByText("No matching templates.")).toBeVisible();
  await search.fill("incident");
  await reports
    .getByRole("button", { name: "Copy Incident summary" })
    .press("Enter");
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

  const insert = reports.getByText("Insert to notes");
  await insert.click();
  await expectModal(reports.locator("#insert-dialog"));
  await expect(reports.getByText("Cancel")).not.toHaveCSS(
    "border-top-color",
    "rgba(0, 0, 0, 0)",
  );
  await reports.getByText("Cancel").click();
  await expect(search).toBeFocused();
  expect((await read()).notes?.source).toBe("Reviewed");
  await insert.click();
  await reports.getByText("Append").click();
  await expect
    .poll(async () => (await read()).notes?.source)
    .toBe(
      "Reviewed\n\n## {{user.name#1}} · {{timestamp#2}}\nReviewed\n{{bookmarks}}",
    );
  await insert.click();
  await expectModal(reports.locator("#insert-dialog"));
  await reports.getByText("Overwrite").click();
  await expect.poll(async () => (await read()).notes?.source).toMatch(/^## /);
  // Wait for focus restoration after the write so it cannot dismiss the menu.
  await expect(search).toBeFocused();
  await page.locator("#application-menu").click();
  await page.locator("#manage-outcomes").click();
  await expect(page.locator("main")).toHaveAttribute("data-view", "outcomes");
  const deleteReport = reports.locator(".template-entry button.danger");
  await deleteReport.click();
  const reportDeletion = reports.locator(".delete-confirmation");
  await expectModal(reportDeletion);
  await expect(reportDeletion).toContainText("Incident summary");
  await page.keyboard.press("Escape");
  await expect(deleteReport).toBeFocused();
  await reports.getByRole("checkbox", { name: /Incident summary/ }).check();
  const download = page.waitForEvent("download");
  await reports.getByText("Export templates").click();
  const file = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(file.templates).toEqual([
    { name: "Incident summary", body, groups: ["siem.example.org"] },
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
  const review = reports.getByRole("dialog", { name: "Review changes" });
  await expectModal(review);
  const confirm = review.getByText("Confirm import");
  await expect(confirm).toBeDisabled();
  await reports.getByLabel("Resolve conflict").selectOption("Rename");
  await reports.getByLabel("Template name").fill("Follow-up");
  await confirm.click();
  await expect(
    reports.getByRole("button", { name: "Edit template Follow-up" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await reports.getByRole("searchbox").fill("follow");
  await expect(reports.locator(".template-entry")).toHaveCount(1);
  await reports.getByRole("searchbox").fill("");
  const all = reports.getByLabel(/Select all templates/);
  const followUp = reports.getByRole("checkbox", { name: /Follow-up/ });
  await all.check();
  await followUp.uncheck();
  await expect(all).toHaveJSProperty("indeterminate", true);
  await reports
    .getByRole("button", { name: "Edit template Follow-up" })
    .click();
  await reports.getByText("Cancel").click();
  await expect(all).toHaveJSProperty("indeterminate", true);
  await all.check();
  await expect(all).toHaveJSProperty("indeterminate", false);
  await expect(reports.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await reports
    .getByRole("button", { name: "Edit template Follow-up" })
    .click();
  await reports.getByLabel("Template name").fill("Analysis".repeat(8));
  await reports.getByText("Save template").click();
  await expect(
    reports.getByRole("button", {
      name: "Edit template " + "Analysis".repeat(8),
    }),
  ).toBeVisible();
  await page.locator("#workspace-back").click();
  await search.fill("");
  await remove.click();
  await bookmark.locator(".destructive-action").click();
  await expect(links.locator("li")).toHaveCount(1);
  expect(await reports.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  expect(
    await page.evaluate(() => JSON.parse(localStorage.saved).siteActivation),
  ).toBeUndefined();
});

test("analysis choices bind the selected alert's version for copy and insertion", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await context.addInitScript(() => {
    const browser = Reflect.get(globalThis, "browser");
    browser.storage.local = {
      get: async () => ({
        outcomeLibrary: {
          revision: 1,
          items: [
            {
              name: "Alert version",
              body: "Version: {{_version}}",
              groups: [],
            },
          ],
          prompt: true,
        },
      }),
    };
  });
  const url =
    "https://siem.example.org/app/security/cases/18f35590-208b-4ee2-9751-aea84f7343df";
  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: url,
  });
  for (const [value, host] of [
    ["14", "web-01"],
    ["15", "db-02"],
  ] as const) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key: "_version",
        value,
        sourceUrl: url,
        pageTitle: "Case",
        source: { id: value.repeat(32), rule: "Failed login", host },
      },
    });
  }
  const read = async () =>
    (await fixture.send({ type: "stash-read" })).state.stashes.find(
      (s) => s.id === state.activeId,
    )!;
  const page = await fixture.open();
  const panel = page.locator(".outcome-panel");
  const dialog = panel.getByRole("dialog");
  const select = dialog.getByRole("combobox");
  const copy = panel.getByRole("button", { name: "Copy Alert version" });
  await copy.press("Enter");
  await expect(select).toHaveValue("");
  await expect(dialog.locator(".primary")).toBeDisabled();
  await expect(select.locator("option")).toHaveText([
    "Choose…",
    /15.*db-02/,
    /14.*web-01/,
  ]);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await select.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(copies).toEqual([]);
  await page.setViewportSize({ width: 380, height: 640 });
  await copy.click();
  await select.selectOption("2");
  await dialog.locator(".primary").click();
  await expect.poll(() => copies).toEqual(["Version: 15"]);
  expect((await read()).notes?.source ?? "").toBe("");
  await panel
    .getByRole("button", { name: "Insert to notes Alert version" })
    .click();
  await select.selectOption("1");
  await dialog.locator(".primary").click();
  await expect
    .poll(async () => (await read()).notes?.source)
    .toBe("Version: {{_version#1}}");
  expect((await read()).notes?.references[0]?.seq).toBe(1);
});
