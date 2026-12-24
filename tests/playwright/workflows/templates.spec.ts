// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { readFile } from "node:fs/promises";
import { expect, test } from "./coverage-fixture";
import {
  expectDeletion,
  expectFileActions,
  expectSettingsAction,
  expectTransferNotice,
} from "./preferences";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test.beforeEach(async ({ context }) => {
  await context.addInitScript((strings) => {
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
    const state = {
      activeId: id,
      stashes: [{ id, number: 1, lastActivityAt: now, pairs }],
    };
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          if (sessionStorage.getItem("reject")) throw new Error("Rejected");
          sessionStorage.setItem("copied", text);
        },
      },
    });
    const listeners = {
      addListener: () => undefined,
      removeListener: () => undefined,
    };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      storage: { onChanged: listeners, local: { get: async () => ({}) } },
      permissions: { onAdded: listeners, onRemoved: listeners },
      windows: { getCurrent: async () => ({ id: 1 }) },
      runtime: {
        onMessage: listeners,
        sendMessage: async ({ type }: { type: string }) => {
          if (type === "activation-list") return [];
          if (type === "stash-read") return { state };
          return null;
        },
      },
    });
  }, messages);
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
  await panel.getByLabel("Query source").fill("a:{{ip}} b:{{ip}} {{unknown}}");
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
    'a:"new" b:"old" ',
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
  await load("first");
  await confirm.click();
  await expectTransferNotice(panel, "Added 1");
  await panel.getByRole("checkbox", { name: /Select all templates/ }).check();
  await panel.getByRole("button", { name: "Export templates" }).click();
  await expectTransferNotice(panel, "Download requested.");
  await page.setViewportSize({ width: 196, height: 700 });
  await load("second");
  const preview = panel.getByRole("group", { name: "Review changes" });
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
          items: [{ name: "Endpoint", languageId: "kql", body }],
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
  await expect(panel.getByRole("alert")).toContainText("library changed");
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
        { name: "Network", languageId: "kql", body: "source:{{ip}}" },
        { name: "Legacy query", languageId: "retired", body: "old" },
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
