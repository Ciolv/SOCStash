// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { controlOffset, expectBesideCaret } from "./completion";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import { installTemplateBrowser } from "./template-browser";

test("complete query fields from related stashes with explicit undoable choices", async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const now = new Date().toISOString();
  const stashes = [
    "host",
    "source.ip",
    "source.private",
    "host.id",
    "host.name",
    "host.mac",
  ].map((key, i) => {
    const creationUrl =
      "https://" + (i === 2 ? "other" : "logs") + ".example.org/" + i;
    return {
      id: crypto.randomUUID(),
      number: i + 1,
      creationUrl,
      lastActivityAt: now,
      pairs: [
        {
          key,
          value: "private-value",
          seq: 1,
          position: 1,
          captureTimestamp: now,
          sourceUrl: creationUrl,
          pageTitle: "",
          captureMethod: "selection",
        },
      ],
    };
  });
  const state = { activeId: stashes[0].id, stashes };
  await installTemplateBrowser(
    context,
    state,
    [],
    [{ id: "logs", pattern: "https://logs.example.org/*" }],
  );
  await page.setViewportSize({ width: 320, height: 800 });
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  await panel.getByText("New template").click();
  await panel.getByLabel("Template name").fill("Address");
  const language = panel.locator("#tpl-language");
  await language.selectOption("kql");
  const source = panel.getByLabel("Query source");
  const list = panel.getByRole("listbox", { name: "Field suggestions" });
  await page.setViewportSize({ width: 540, height: 900 });
  await source.focus();
  const hint = panel.locator("#tpl-hint");
  const offset = await controlOffset(source, hint);
  await source.pressSequentially("sou");
  await expect(list).toHaveText("source.ip");
  await expectBesideCaret(source, list);
  expect(await controlOffset(source, hint)).toEqual(offset);
  await page.setViewportSize({ width: 320, height: 800 });
  await expectBesideCaret(source, list);
  await source.press("ArrowDown");
  await source.press("Enter");
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
  await source.press("Control+z");
  await expect(source).toHaveValue("sou");
  await source.press("End");
  await source.pressSequentially("rce.ip");
  await expect(list).toBeVisible();
  await source.press("Escape");
  await expect(list).toBeHidden();
  await expect(source).toHaveValue("source.ip");
  await source.pressSequentially(" : {{sou");
  await list.getByRole("option").hover();
  await expect(source).toBeFocused();
  await expect(source).toHaveValue("source.ip : {{sou");
  await page.keyboard.press("Enter");
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
  await source.press("Control+z");
  await expect(source).toHaveValue("source.ip : {{sou");
  await source.press("Control+y");
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
  await language.selectOption("esql");
  await source.pressSequentially("FROM logs-* | WHERE sou");
  await list.getByRole("option").click();
  await expect(source).toHaveValue(
    "FROM logs-* | WHERE source.ip == {{source.ip}}",
  );
  await language.selectOption("kql");
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
  await panel.getByText("Save template").click();
  await panel.getByRole("button", { name: "Edit template Address" }).click();
  await language.selectOption("lucene");
  await page.setViewportSize({ width: 196, height: 410 });
  const lead = "user.name: analyst AND ".repeat(12) + "\n";
  await source.fill(lead);
  await source.press("Control+End");
  await source.pressSequentially("hos");
  await expectBesideCaret(source, list, "wrapped");
  await source.evaluate((el) => el.scrollIntoView({ block: "end" }));
  await expectBesideCaret(source, list, "above");
  await source.press("ArrowDown");
  await source.press("Enter");
  await expect(source).toHaveValue(lead + "host : {{host}}");
  await source.fill("");
  await source.pressSequentially("so");
  await expect(list).toBeVisible();
  await source.press("Tab");
  await expect(list).toBeHidden();
  await expect(source).toHaveValue("so");
  await source.fill("");
  await source.pressSequentially("sou");
  await list.getByRole("option").click();
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
});

for (const query of [false, true]) {
  const title = query ? "Query" : "Analysis";
  test(
    title + " templates offer history and live placeholders",
    async ({ page, context }) => {
      test.setTimeout(90_000);
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const counts = [
        { group: "logs", key: "host.name", query: false },
        { group: "logs", key: "query-id", query: true },
        { group: "other", key: "private", query: false },
      ].map((row) => ({
        ...row,
        day: now.slice(0, 10),
        total: 3,
        automatic: false,
        alert: null,
      }));
      const state = {
        activeId: id,
        stashes: [
          {
            id,
            number: 1,
            name: "Investigation",
            lastActivityAt: now,
            pairs: [],
            creationUrl: "https://logs.example.org/1",
          },
        ],
        insights: { enabled: true, policies: [], counts },
      };
      await installTemplateBrowser(
        context,
        state,
        [],
        [
          { id: "logs", pattern: "https://logs.example.org/*" },
          { id: "other", pattern: "https://other.example.org/*" },
        ],
      );
      await page.setViewportSize({ width: 425, height: 900 });
      await openStashSidebar(page);
      await page.locator("#application-menu").click();
      await page
        .locator(query ? "#manage-templates" : "#manage-outcomes")
        .click();
      const panel = page.locator(".template-settings:visible");
      await panel.getByText("New template").click();
      await panel.getByLabel("Template name").fill("Investigation summary");
      if (query) await panel.locator("#tpl-language").selectOption("kql");
      const source = panel.getByLabel(
        query ? "Query source" : "Markdown source",
      );
      const list = panel.getByRole("listbox", { name: "Field suggestions" });
      await source.pressSequentially("{{");
      await expectBesideCaret(source, list);
      await expect(list.getByRole("option")).toHaveCount(9);
      await expect(list).not.toContainText("private");
      await expect(list).not.toContainText("query-id");
      await source.press("ArrowDown");
      await page.setViewportSize({ width: 196, height: 900 });
      await expectBesideCaret(source, list);
      await page.setViewportSize({ width: 425, height: 900 });
      await source.press("Enter");
      await expect(source).toHaveValue("{{host.name}}");
      await source.press("Control+z");
      await expect(source).toHaveValue("{{");
      await source.press("End");
      await source.pressSequentially("sta");
      const name = list.getByRole("option", { name: /^\{\{stash\.name/ });
      await expect(name.locator("small")).toHaveText(/\S/);
      await name.hover();
      await source.press("Enter");
      await expect(source).toHaveValue("{{stash.name}}");
      await source.pressSequentially(" {{");
      await source.press("Escape");
      await expect(list).toBeHidden();
      await expect(source).toHaveValue("{{stash.name}} {{");
      await source.fill("");
      await source.pressSequentially("{{not");
      await list.getByRole("option").click();
      await expect(source).toHaveValue("{{notes}}");
      if (query) await source.fill("case: {{stash.name}}");
      await panel.getByText("Save template").click();
      await panel
        .getByRole("button", { name: "Edit template Investigation summary" })
        .click();
      await source.press("Control+End");
      await source.pressSequentially(" {{host");
      await list.getByRole("option").click();
      await expect(source).toHaveValue(/ \{\{host\.name\}\}$/);
      await panel.getByText("Cancel").click();
      if (query) {
        await page.locator("#workspace-back").click();
        await page.locator(".query-library .template-copy").click();
        await expect
          .poll(() => page.evaluate(() => sessionStorage.getItem("copied")))
          .toBe('case: "Investigation"');
      }
    },
  );
}
