// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { readFile } from "node:fs/promises";
import { expect, test } from "./coverage-fixture";
import {
  expectDeletion,
  expectModal,
  expectFileActions,
  expectSettingsAction,
  expectTransferNotice,
} from "./preferences";
import { openStashSidebar } from "./stash-sidebar";
import { installTemplateBrowser } from "./template-browser";

test.beforeEach(async ({ context }) => {
  const id = "00000000-0000-0000-0000-000000000001";
  const now = new Date().toISOString();
  const pairs = ["old", "new"].map((value, index) => ({
    key: "ip",
    value,
    seq: index + 1,
    position: index + 1,
    captureTimestamp: now,
    sourceUrl: "fixture",
    pageTitle: "",
    captureMethod: "selection",
  }));
  pairs.push({ ...pairs[0], key: "port", value: "80", seq: 3, position: 3 });
  const state = {
    activeId: id,
    stashes: [{ id, number: 1, lastActivityAt: now, pairs }],
  };
  await installTemplateBrowser(context, state, ["kql", "lucene", "esql"]);
});

test("save and edit announce success briefly in the same live region", async ({
  page,
}) => {
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  const status = page.locator(".toast-announcement");
  await expect(status).toHaveRole("status");
  await expect(status).toHaveAttribute("aria-atomic", "true");
  await expect(status).toBeEmpty();
  const region = await status.elementHandle();
  await panel.getByText("New template").click();
  await expect(panel.getByLabel("Template name")).toBeFocused();
  await panel.getByText("Cancel").press("Enter");
  await expect(panel.getByText("New template")).toBeFocused();
  await panel.getByText("New template").press("Enter");
  await panel.getByLabel("Template name").fill("Address");
  await panel.locator("#tpl-language").selectOption("kql");
  const source = panel.getByLabel("Query source");
  const save = panel.getByText("Save template");
  await source.fill("{{ip}}");
  await save.click();
  await expect(status).toHaveText("Template saved.");
  await expect(panel.getByText("New template")).toBeFocused();
  const edit = panel.getByRole("button", { name: "Edit template Address" });
  await edit.click();
  await source.fill("host:{{ip}}");
  await save.click();
  await expect(status).toHaveText("Template saved.");
  await expect(edit).toBeFocused();
  await expect(page.locator(".toast")).toHaveCount(2);
  const search = panel.getByRole("searchbox");
  await search.focus();
  await page.mouse.move(0, 0);
  await expect(status).toBeEmpty({ timeout: 8000 });
  await expect(search).toBeFocused();
  expect(await region.evaluate((node) => node.isConnected)).toBe(true);
});

test("copies independent occurrences and keeps source after reload", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 196, height: 700 });
  await openStashSidebar(page);
  const panel = page.locator(".query-library");
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  await expect(panel.locator(".template-settings")).toBeVisible();
  await expect(panel.locator("#tpl-search")).toBeHidden();
  await panel.getByText("New template").click();
  await panel.getByLabel("Template name").fill("Address");
  await panel.locator("#tpl-language").selectOption("kql");
  await panel.getByLabel("Query source").fill("{{");
  await panel.getByText("Save template").click();
  await expect(panel.getByRole("alert")).toContainText("braces");
  await expect(page.locator(".toast-announcement")).toBeEmpty();
  await panel
    .getByLabel("Query source")
    .fill("a:{{ip}} AND b:{{ip}} AND {{unknown}}");
  await panel.getByText("Save template").click();
  await expect(panel.locator(".template-entry")).toHaveCount(1);
  await panel.locator(".template-entry button.danger").click();
  const deletion = panel.locator(".delete-confirmation");
  await expectDeletion(deletion);
  await expect(deletion).toContainText("Address");
  await deletion.getByRole("button", { name: "Cancel" }).click();
  await expectFileActions(panel, "Import templates");
  const selected = panel.getByRole("button", { name: "Export templates" });
  await expectSettingsAction(selected);
  await expect(selected).toBeDisabled();
  await panel.locator(".template-entry").getByRole("checkbox").check();
  await expect(selected).toBeEnabled();
  await selected.click();
  await expectTransferNotice(panel, "Download requested.");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await page.locator("#workspace-back").click();
  await panel.locator("#tpl-search").fill("missing");
  await expect(panel.locator(".template-copy")).toHaveCount(0);
  await panel.locator("#tpl-search").fill("add");
  const copy = panel.getByRole("button", { name: "Address", exact: true });
  await expect(copy).toBeVisible();
  await openStashSidebar(page, "reload");
  await copy.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Copy" })).toBeDisabled();
  await dialog.locator("select").first().selectOption("2");
  await dialog.locator("select").last().selectOption("1");
  await expect(dialog.getByRole("button", { name: "Copy" })).toBeEnabled();
  expect(
    await page.evaluate(() => sessionStorage.getItem("copied")),
  ).toBeNull();
  await dialog.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator(".toast-announcement")).toContainText("unknown");
  expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe(
    'a:"new" AND b:"old" AND ',
  );
  await copy.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("reviews conflicts and offers exact text on clipboard rejection", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openStashSidebar(page);
  const panel = page.locator(".query-library");
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  await expect(panel.locator(".template-settings")).toBeVisible();
  await expect(panel.locator("#tpl-search")).toBeHidden();
  const load = (body: string) =>
    panel.locator('input[type="file"]').setInputFiles({
      name: "templates.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          documentType: "socstash-query-templates",
          schemaVersion: 1,
          templates: [{ name: "Sample", body, languageId: "kql" }],
        }),
      ),
    });
  const confirm = panel.getByText("Confirm import");
  const input = panel.getByLabel("Import templates");
  await input.setInputFiles({
    name: "templates.json",
    mimeType: "application/json",
    buffer: Buffer.from([0xff]),
  });
  await expect(panel.getByRole("alert")).toContainText(
    "Cannot read a valid query template document",
  );
  await expect(input).toHaveValue("");
  await load("first");
  await confirm.click();
  await expectTransferNotice(panel, "Added 1");
  await panel.getByRole("checkbox", { name: /Select all templates/ }).check();
  await panel.getByRole("button", { name: "Export templates" }).click();
  await expectTransferNotice(panel, "Download requested.");
  await page.setViewportSize({ width: 196, height: 700 });
  await load("second");
  const preview = panel.getByRole("dialog", { name: "Review changes" });
  await expectModal(preview);
  await expect(preview.locator("pre")).toHaveText(["first", "second"]);
  await preview.getByLabel("Resolve conflict").selectOption("Rename");
  await expect(preview.locator(".settings-error")).toBeVisible();
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(confirm).toBeDisabled();
  await panel.getByLabel("Resolve conflict").selectOption("Replace");
  await confirm.click();
  await expectTransferNotice(panel, "replaced 1");
  await page.evaluate(() => sessionStorage.setItem("reject", "1"));
  await page.locator("#workspace-back").click();
  await panel.getByRole("button", { name: "Sample", exact: true }).click();
  await expect(panel.getByLabel("Select and copy manually")).toHaveValue(
    "second",
  );
});

test("rejects stale library writes and refreshes an open conflict", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openStashSidebar(page);
  const panel = page.locator(".query-library");
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  await expect(panel.locator(".template-settings")).toBeVisible();
  await expect(panel.locator("#tpl-search")).toBeHidden();
  const write = async (body: string, revision: number) =>
    page.evaluate(
      async ({ body, revision }) => {
        const { exchange } = await import("/js/templates/library.js");
        const result = await exchange({
          revision,
          items: [{ name: "Endpoint", bodies: [{ languageId: "kql", body }] }],
        });
        if (result.saved) {
          const channel = new BroadcastChannel("socstash-query-templates");
          channel.postMessage(result.library.revision);
          channel.close();
        }
        return result.saved;
      },
      { body, revision },
    );
  expect(await write("saved", 0)).toBe(true);
  await expect(panel.locator(".template-copy")).toHaveText("Endpoint");
  await panel.locator('input[type="file"]').setInputFiles({
    name: "templates.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        documentType: "socstash-query-templates",
        schemaVersion: 1,
        templates: [{ name: "Endpoint", body: "imported", languageId: "kql" }],
      }),
    ),
  });
  const confirm = panel.getByText("Confirm import");
  await panel.getByLabel("Resolve conflict").selectOption("Replace");
  await expect(confirm).toBeEnabled();
  expect(await write("external", 1)).toBe(true);
  expect(await write("stale", 1)).toBe(false);
  await expect(confirm).toBeDisabled();
  const review = panel.getByRole("dialog", { name: "Review changes" });
  await expect(review.getByRole("alert")).toContainText("library changed");
  await page.keyboard.press("Escape");
  await expect(review).toBeHidden();
  await page.locator("#workspace-back").click();
  await panel.locator(".template-copy").click();
  await expect(page.locator(".toast-announcement")).toContainText("Copied");
  expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe(
    "external",
  );
});

test("template choices and recovery remain legible on a narrow dark sidebar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 700 });
  await page.emulateMedia({ colorScheme: "dark" });
  await openStashSidebar(page);
  await page.evaluate(async () => {
    const { exchange } = await import("/js/templates/library.js");
    const result = await exchange({
      revision: 0,
      items: [
        {
          name: "Network",
          bodies: [{ languageId: "kql", body: "source:{{ip}}" }],
        },
        {
          name: "Legacy query",
          bodies: [{ languageId: "retired", body: "old" }],
        },
      ],
    });
    new BroadcastChannel("socstash-query-templates").postMessage(
      result.library.revision,
    );
  });
  const result = page.locator(".template-copy:disabled");
  await expect(result).toContainText("Language unavailable");
  await expect(result.locator("small")).toHaveCSS("grid-column-start", "2");
  await page.getByRole("button", { name: "Network", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("mark")).toHaveCSS("color", "rgb(118, 225, 173)");
  const copy = dialog.getByRole("button", { name: "Copy" });
  await expect(copy).toBeDisabled();
  await dialog.getByRole("combobox").selectOption("1");
  await expect(copy).toHaveCSS("background-color", "rgb(32, 63, 51)");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.evaluate(() => sessionStorage.setItem("reject", "1"));
  await copy.click();
  const panel = page.locator(".query-library");
  await expect(panel.getByRole("alert")).toContainText(
    "Clipboard write failed",
  );
  const close = panel.getByRole("button", { name: "Close", exact: true });
  await expect(close).toHaveCSS("border-top-style", "solid");
  await close.click();
  await expect(panel.getByRole("alert")).toBeEmpty();
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const review = panel.getByRole("button", {
    name: "Review removal for retired",
  });
  await review.click();
  await expectModal(dialog);
  await expect(dialog).toContainText("Legacy query");
  await expect(dialog.getByText("Export and then delete")).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(review).toBeFocused();
});

test("startup recovery uses a labeled keyboard control in dark mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 400 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/blazor.webassembly.js", (route) => route.abort());
  await page.goto("/");
  const banner = page.locator("#blazor-error-ui");
  await banner.evaluate((el) => (el.style.display = "block"));
  await expect(banner).toHaveCSS("color", "rgb(234, 246, 240)");
  const dismiss = banner.getByRole("button", { name: "Dismiss" });
  await banner.getByRole("link").focus();
  await page.keyboard.press("Tab");
  await expect(dismiss).toBeFocused();
  expect(await banner.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});

test("template downloads contain exactly the selection across filters and pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  const button = panel.getByRole("button", { name: "Export templates" });
  await expect(button).toBeDisabled();
  const templates = Array.from({ length: 11 }, (_, i) => ({
    name: "Host " + String(i + 1).padStart(2, "0"),
    languageId: "kql",
    body: "host:{{host}}",
  }));
  await panel.getByLabel("Import templates").setInputFiles({
    name: "templates.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        documentType: "socstash-query-templates",
        schemaVersion: 1,
        templates: [...templates].reverse(),
      }),
    ),
  });
  await panel.getByText("Confirm import").click();
  const rows = panel.locator(".template-entry");
  await expect(rows).toHaveCount(10);
  const all = panel.getByRole("checkbox", { name: /Select all templates/ });
  await expect(button).toBeDisabled();
  await rows.nth(1).getByRole("checkbox").check();
  await expect(all).toHaveJSProperty("indeterminate", true);
  await expect(all).toHaveAccessibleName(/1\/11/);
  const exported = async () => {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      button.click(),
    ]);
    const json = await readFile(await download.path(), "utf8");
    return JSON.parse(json).templates;
  };
  expect(await exported()).toEqual([templates[1]]);
  await panel.getByRole("searchbox").fill("Host 11");
  await expect(rows).toHaveCount(1);
  await expect(panel.locator(".file-actions")).toHaveCSS(
    "margin-block-start",
    "0px",
  );
  await rows.first().getByRole("checkbox").check();
  expect(await exported()).toEqual([templates[10], templates[1]]);
  await all.press("Space");
  await expect(all).toBeChecked();
  await expect(all).toHaveJSProperty("indeterminate", false);
  expect(await exported()).toEqual([...templates].reverse());
  await all.uncheck();
  await expect(button).toBeDisabled();
  await panel.getByRole("searchbox").clear();
  await expect(rows.locator(":checked")).toHaveCount(0);
});

test("authored languages survive edits and a one-off copy resolves only the chosen source", async ({
  page,
}) => {
  await page.setViewportSize({ width: 196, height: 700 });
  await page.emulateMedia({ colorScheme: "dark" });
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  await panel.getByText("New template").click();
  await panel.getByLabel("Template name").fill("Address");
  const language = panel.locator("#tpl-language");
  const editor = panel.getByLabel("Query source");
  const save = panel.getByText("Save template");
  const mirror = panel.locator(".query-editor:visible pre");
  for (const [id, source] of [
    ["kql", "ip: {{ip}}"],
    ["lucene", 'source:{{ip}} AND tag:"<b>example</b>"'],
    ["esql", "FROM logs | WHERE ip == {{ip}} |"],
  ]) {
    await language.selectOption(id);
    await editor.fill(source);
    await expect(mirror).toBeVisible();
    await expect(mirror).toHaveText(source);
    await expect(mirror.locator('[data-token="Placeholder"]')).toHaveText(
      "{{ip}}",
    );
    await expect(mirror.locator("b")).toHaveCount(0);
  }
  await language.selectOption("kql");
  await expect(editor).toHaveValue("ip: {{ip}}");
  await save.click();
  const warning = panel.locator(".query-warning");
  await expect(warning).toBeFocused();
  await expect(warning).toContainText("ES|QL");
  await expect(warning).toContainText("line 1");
  await expect(language).toHaveValue("esql");
  const anyway = panel.getByRole("button", { name: "Save anyway" });
  await expect(anyway).toBeVisible();
  await editor.press("Control+End");
  await editor.press("Space");
  await expect(anyway).toHaveCount(0);
  await editor.press("Control+z");
  await expect(editor).toHaveValue("FROM logs | WHERE ip == {{ip}} |");
  await save.click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await anyway.press("Enter");
  await expect(panel.locator(".template-entry")).toHaveCount(1);
  await panel.getByRole("button", { name: "Edit template Address" }).click();
  await language.selectOption("esql");
  await expect(editor).toHaveValue("FROM logs | WHERE ip == {{ip}} |");
  await panel.getByRole("button", { name: "Remove version" }).click();
  await save.click();
  await expect(panel.locator(".template-entry")).toHaveCount(1);
  await page.locator("#workspace-back").click();
  await page.locator(".template-copy").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /Copy in/ })).toHaveCount(2);
  await dialog.getByRole("button", { name: "Copy in Lucene" }).press("Enter");
  await dialog.getByRole("combobox").selectOption("1");
  await dialog.getByRole("button", { name: "Copy" }).click();
  await expect(page.locator(".toast-announcement")).toContainText("Copied");
  expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe(
    'source:"old" AND tag:"<b>example</b>"',
  );
});

test("native source stays readable when highlighting cannot load", async ({
  page,
}) => {
  await page.route("**/js/templates/editor.js", (route) => route.abort());
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  await panel.getByText("New template").click();
  await panel.getByLabel("Template name").fill("Offline");
  await panel.locator("#tpl-language").selectOption("kql");
  const editor = panel.getByLabel("Query source");
  await editor.fill("ip: {{ip}}");
  await expect(editor).not.toHaveCSS("color", "rgba(0, 0, 0, 0)");
  await expect(panel.locator(".query-editor:visible pre")).toBeHidden();
  await panel.getByText("Save template").click();
  await expect(panel.locator(".template-entry")).toHaveCount(1);
});

test("one template follows the active stash language on every copy", async ({
  page,
}) => {
  await openStashSidebar(page);
  await page.evaluate(async () => {
    const { exchange } = await import("/js/templates/library.js");
    const result = await exchange({
      revision: 0,
      items: [
        {
          name: "By port",
          bodies: [
            { languageId: "kql", body: "source.port: {{port}}" },
            { languageId: "lucene", body: "source.port:{{port}}" },
            {
              languageId: "esql",
              body: "FROM logs | WHERE source.port == {{port}}",
            },
          ],
        },
      ],
    });
    new BroadcastChannel("socstash-query-templates").postMessage(
      result.library.revision,
    );
  });
  const selector = page.locator("#stash-language");
  const button = page.getByRole("button", { name: "By port", exact: true });
  for (const [id, expected] of [
    ["kql", 'source.port: "80"'],
    ["lucene", 'source.port:"80"'],
    ["esql", 'FROM logs | WHERE source.port == "80"'],
  ]) {
    await selector.selectOption(id);
    await expect(selector).toBeEnabled();
    await expect(selector).toHaveValue(id);
    await button.click();
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("copied")))
      .toBe(expected);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.evaluate(() => sessionStorage.setItem("reject", "1"));
  await button.click();
  const manual = page.getByLabel("Select and copy manually");
  await expect(manual).toHaveValue('FROM logs | WHERE source.port == "80"');
  await selector.selectOption("lucene");
  await expect(manual).toHaveCount(0);
});

test("query source keeps native editing, scrolling and forced-color text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 660 });
  await openStashSidebar(page);
  await page.locator("#application-menu").click();
  await page.locator("#manage-templates").click();
  const panel = page.locator(".template-settings");
  await panel.getByText("New template").press("Enter");
  await panel.locator("#tpl-language").selectOption("esql");
  const source = panel.getByLabel("Query source");
  const mirror = panel.locator(".query-editor:visible pre");
  const long = "FROM logs-*\n" + "| WHERE source.ip == {{ip}}\n".repeat(12);
  await source.fill(long);
  await source.press("Control+End");
  await source.pressSequentially("| LIMIT 5");
  await expect(mirror).toHaveText(long + "| LIMIT 5");
  const top = await source.evaluate((field) => field.scrollTop);
  expect(top).toBeGreaterThan(0);
  await expect(mirror).toHaveJSProperty("scrollTop", top);
  await source.press("Control+Home");
  await expect(mirror).toHaveJSProperty("scrollTop", 0);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(mirror).toBeHidden();
  await expect(source).not.toHaveCSS("color", "rgba(0, 0, 0, 0)");
  await source.press("Tab");
  await expect(panel.getByText("Save template")).toBeFocused();
});
