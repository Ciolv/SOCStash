// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type Page } from "@playwright/test";
import {
  expectDeletion,
  expectModal,
  expectFileActions,
  expectSettingsAction,
} from "./preferences";
import { openSidebar, openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

async function openManagedSites(page: Page) {
  await page.locator("#application-menu").press("Enter");
  await page.locator("#manage-sites").press("Enter");
  await expect(page.locator(".managed-sites")).toBeVisible();
}

test("the Blazor host renders site management through the application menu", async ({
  page,
}) => {
  await openSidebar(page);
  await openManagedSites(page);

  await expect(
    page.getByRole("heading", { name: "Managed sites", exact: true }),
  ).toBeVisible();
});

test("narrow sidebars converge on committed changes and rehydrate when reopened", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const pattern = `https://example.test/${"long".repeat(50)}/*`;
  const removeLabel = "Remove this managed site from the configured list";
  await context.addInitScript(
    ({ strings, pattern, removeLabel }) => {
      const read = () =>
        JSON.parse(localStorage.getItem("test-stashes") ?? "null") ?? {
          activeId: "00000000-0000-0000-0000-000000000001",
          stashes: [
            {
              id: "00000000-0000-0000-0000-000000000001",
              number: 1,
              lastActivityAt: "2026-01-01T00:00:00Z",
              pairs: [
                { key: "key", value: "x".repeat(200), position: 1, seq: 1 },
              ],
            },
          ],
        };
      const notifications = new Set<(event: { type: string }) => void>();
      const notify = () =>
        notifications.forEach((listener) =>
          listener({ type: "stash-changed" }),
        );
      addEventListener("storage", notify);
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) =>
            key === "removeSite" ? removeLabel : strings[key].message,
        },
        storage: { onChanged: { addListener: () => undefined } },
        permissions: {
          onAdded: { addListener: () => undefined },
          onRemoved: { addListener: () => undefined },
        },
        runtime: {
          onMessage: {
            addListener: (listener: (event: { type: string }) => void) =>
              notifications.add(listener),
            removeListener: (listener: (event: { type: string }) => void) =>
              notifications.delete(listener),
          },
          sendMessage: ({ type, id }: { type: string; id: string }) => {
            let reply: unknown = [{ pattern, status: "active" }];
            if (type !== "activation-list") {
              const state = read();
              if (type === "stash-create") {
                state.activeId = "00000000-0000-0000-0000-000000000002";
                state.stashes.push({
                  id: state.activeId,
                  number: 2,
                  lastActivityAt: "2026-01-02T00:00:00Z",
                  pairs: [],
                });
              }
              if (type === "stash-select") {
                state.activeId = id;
                const selected = state.stashes.find(
                  (stash: { id: string }) => stash.id === id,
                );
                selected.lastActivityAt = "2026-01-03T00:00:00Z";
              }
              if (type === "stash-create" || type === "stash-select") {
                localStorage.setItem("test-stashes", JSON.stringify(state));
                notify();
              }
              reply = { state };
            }
            return Promise.resolve(reply);
          },
        },
      });
    },
    { strings: messages, pattern, removeLabel },
  );
  const first = await context.newPage();
  const second = await context.newPage();
  for (const page of [first, second]) {
    await page.setViewportSize({ width: 220, height: 640 });
    await openStashSidebar(page);
    await expect(page.locator("#stash-switcher")).toContainText("1");
    await expect(page.locator(".stash-panel")).toHaveAccessibleName(/Stash 1/);
    await openManagedSites(page);
    const sites = page.getByRole("region", { name: "Managed sites" });
    const entry = sites.getByRole("article", { name: pattern });
    await expect(entry.getByText(pattern, { exact: true })).toBeVisible();
    await expect(entry.getByText("Enabled", { exact: true })).toBeVisible();
    const remove = entry.getByRole("button", {
      name: `${removeLabel}: ${pattern}`,
    });
    await sites.getByRole("button", { name: "Add site" }).press("Tab");
    await expect(remove).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(220);
    await page.locator("#workspace-back").click();
    const value = page.locator(".stash-value:visible");
    await expect(value).toHaveText("x".repeat(200));
    expect(
      await value.evaluate((element) => getComputedStyle(element).userSelect),
    ).not.toBe("none");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(220);
  }
  await first.getByRole("button", { name: "New stash" }).press("Enter");
  for (const page of [first, second]) {
    await expect(page.locator("#stash-switcher")).toContainText("2");
    await expect(page.locator(".stash-value")).toHaveCount(0);
  }
  const switcher = first.locator("#stash-switcher");
  await switcher.press("Enter");
  const previous = first
    .locator(".stash-select")
    .and(first.getByRole("button", { name: /^Stash 1\b/ }));
  await previous.press("Enter");
  await expect(switcher).toBeFocused();
  await expect(switcher).toHaveAttribute("aria-expanded", "false");
  await expect(switcher).toContainText("1");
  await expect(first.locator(".stash-value:visible")).toHaveText(
    "x".repeat(200),
  );
  await second.close();
  const reopened = await context.newPage();
  await openStashSidebar(reopened);
  await expect(reopened.locator("#stash-switcher")).toContainText("1");
});

test("site files round trip by keyboard at minimum width", async ({ page }) => {
  const pattern = "https://alerts.production-security-operations.example/*";
  await page.addInitScript(
    ({ messages, pattern }) => {
      let status = "revoked";
      let saved = false;
      const listeners = new Set<(changes: object, area: string) => void>();
      const signal = {
        addListener: () => undefined,
        removeListener: () => undefined,
      };
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof messages) => messages[key].message,
        },
        storage: {
          onChanged: {
            addListener: (
              listener: (changes: object, area: string) => void,
            ) => {
              listeners.add(listener);
            },
            removeListener: (
              listener: (changes: object, area: string) => void,
            ) => {
              listeners.delete(listener);
            },
          },
        },
        permissions: {
          onAdded: signal,
          onRemoved: signal,
          request: async () => true,
        },
        runtime: {
          onMessage: signal,
          sendMessage: async ({
            type,
            raw,
            confirmed,
          }: {
            type: string;
            raw: string;
            confirmed?: string;
          }) => {
            if (type === "sites-export")
              return JSON.stringify({ schemaVersion: 1, entries: [pattern] });
            if (type === "sites-import") {
              if (raw === "{}") return { error: "sitesInvalid" };
              if (JSON.parse(raw).entries[0] !== pattern)
                throw new Error("unexpected pattern");
              const imported = saved ? 0 : 1;
              if (!confirmed)
                return {
                  preview: {
                    counts: { imported, skipped: 0, duplicates: 1 - imported },
                    sites: saved ? [] : [{ pattern, active: false }],
                  },
                };
              saved = true;
              listeners.forEach((listen) =>
                listen({ siteActivation: {} }, "local"),
              );
              return { imported, skipped: 0, duplicates: 1 - imported };
            }
            if (type === "activation-save") status = "active";
            if (type === "activation-list" || type === "activation-save")
              return saved ? [{ pattern, status }] : [];
            return null;
          },
        },
      });
    },
    { messages, pattern },
  );
  await page.setViewportSize({ width: 196, height: 640 });
  await openSidebar(page);
  await openManagedSites(page);
  await expectFileActions(page.locator(".managed-sites"), "Import sites");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export sites" }).press("Enter");
  const path = await (await download).path();
  const notice = page.locator(".toast .transfer-notice");
  await expect(notice).toHaveText("Download requested.");
  await expect(notice.locator("svg")).toBeVisible();
  await expect(notice).toHaveCount(0, { timeout: 8000 });
  const input = page.getByLabel("Import sites");
  await page.emulateMedia({ colorScheme: "light" });
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  const result = page.locator("#site-result");
  await expect(result).toHaveRole("alert");
  await expect(result).toContainText("Invalid sites file.");
  await expect(result.locator("strong")).toHaveText("Error");
  await expect(result.locator("svg")).toBeVisible();
  await expect(result).toHaveCSS("color", "rgb(163, 44, 53)");
  await input.setInputFiles(path);
  const review = page.getByRole("dialog", { name: "Review changes" });
  await expectModal(review);
  const confirm = review.getByRole("button", { name: "Confirm import" });
  await expect(review).toContainText(pattern);
  await expect(review).toContainText("Inactive");
  await expect(page.locator(".site-state")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await review.getByRole("button", { name: "Cancel" }).press("Enter");
  await expect(review).toBeHidden();
  await expect(page.locator(".site-state")).toHaveCount(0);
  await input.setInputFiles(path);
  await confirm.press("Enter");
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Imported 1, skipped 0, duplicates 0." }),
  ).toBeVisible();
  await input.setInputFiles(path);
  await expect(review).toContainText("Duplicates 1");
  await confirm.press("Enter");
  await expect(page.locator(".toast-announcement")).toHaveText(
    "Imported 0, skipped 0, duplicates 1.",
  );
  await expect(notice.first()).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(notice).toHaveCount(0, { timeout: 8000 });
  await page
    .getByRole("button", { name: "Grant access: " + pattern })
    .press("Enter");
  await expect(page.locator(".site-state")).toHaveText("Enabled");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  const remove = page.getByRole("button", { name: "Remove: " + pattern });
  await expectSettingsAction(remove);
  const row = page.getByRole("article", { name: pattern });
  const url = row.locator(".site-pattern");
  const narrowHeight = await url.evaluate((element) => element.clientHeight);
  await page.setViewportSize({ width: 528, height: 640 });
  expect(await url.evaluate((element) => element.clientHeight)).toBeLessThan(
    narrowHeight,
  );
  const centers = await Promise.all(
    [url, row.locator(".site-state"), remove].map((item) =>
      item.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return rect.y + rect.height / 2;
      }),
    ),
  );
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(5);
  await remove.press("Enter");
  const prompt = row.locator(".delete-confirmation");
  await expectDeletion(prompt);
  await expect(prompt).toContainText(pattern);
  await expect(prompt.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(prompt).toHaveCount(0);
  await expect(remove).toBeVisible();
});
