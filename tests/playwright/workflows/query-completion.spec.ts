// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import { installTemplateBrowser } from "./template-browser";

test("complete query fields from related stashes with explicit undoable choices", async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  const now = new Date().toISOString();
  const stashes = ["host", "source.ip", "source.private"].map((key, i) => {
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
  await source.pressSequentially("sou");
  await expect(list).toHaveText("source.ip");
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
  await list.getByRole("option").click();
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
  await source.pressSequentially("sou");
  await list.getByRole("option").click();
  await expect(source).toHaveValue("source.ip : {{source.ip}}");
});
