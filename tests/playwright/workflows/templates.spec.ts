// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import {
  expectDeletion,
  expectFileActions,
  expectSettingsAction,
  expectTransferNotice,
} from "./preferences";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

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
  await panel.getByLabel("Query source").fill("a:{{ip}} b:{{ip}} {{unknown}}");
  await panel.getByText("Save template").click();
  await expect(panel.locator(".template-entry")).toHaveCount(1);
  await panel.locator(".template-entry button.danger").click();
  const deletion = panel.locator(".delete-confirmation");
  await expectDeletion(deletion);
  await expect(deletion).toContainText("Address");
  await deletion.getByRole("button", { name: "Cancel" }).click();
  await expectFileActions(panel, "Import templates");
  const selected = panel.getByRole("button", { name: "Export selected" });
  await expectSettingsAction(selected);
  await expect(selected).toBeDisabled();
  await panel.getByRole("checkbox").check();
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
  await expect(panel.getByRole("status")).toContainText("unknown");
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
  await panel.getByRole("button", { name: "Export all" }).click();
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
  await expect(panel.getByRole("status")).toContainText("replaced 1");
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
  await expect(panel.getByRole("status")).toContainText("Copied");
  expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe(
    "external",
  );
});
