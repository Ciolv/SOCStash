// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("keyboard editing saves, traverses, and reflows in a narrow sidebar", async ({
  page,
}) => {
  await page.addInitScript((strings) => {
    const state = {
      activeId: "00000000-0000-0000-0000-000000000001",
      stashes: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          number: 1,
          lastActivityAt: "2026-01-01T00:00:00Z",
          captureCount: 1,
          pairs: [
            {
              key: "field",
              value: "value",
              seq: 1,
              position: 1,
              captureTimestamp: "2026-01-01T00:00:00Z",
              sourceUrl: "",
              pageTitle: "",
              captureMethod: "selection",
            },
          ],
        },
      ],
    };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      storage: { onChanged: { addListener() {} } },
      permissions: {
        onAdded: { addListener() {} },
        onRemoved: { addListener() {} },
      },
      runtime: {
        onMessage: { addListener() {}, removeListener() {} },
        sendMessage: (request: {
          type: string;
          edit?: { key: string; value: string };
        }) => {
          if (request.type === "activation-list") return Promise.resolve([]);
          if (request.type === "stash-delete-duplicate")
            return Promise.reject(new Error("fixture failure"));
          if (request.type === "stash-edit" && request.edit) {
            if (request.edit.key === "duplicate")
              return Promise.resolve({ state, status: "Duplicate" });
            Object.assign(state.stashes[0].pairs[0], request.edit);
            return Promise.resolve({ state, status: "Saved" });
          }
          return Promise.resolve({ state });
        },
      },
    });
  }, messages);
  await page.setViewportSize({ width: 196, height: 640 });
  await openStashSidebar(page);
  expect(
    await page
      .locator(".stash-value")
      .evaluate((element) => getComputedStyle(element).userSelect),
  ).not.toBe("none");
  await page.setViewportSize({ width: 610, height: 640 });
  const more = page.getByRole("button", { name: "Field actions" });
  await expect(more).toHaveCSS("opacity", "1");
  await page.locator(".stash-key").press("Shift+F10");
  const menu = page.locator("#pair-actions");
  await expect(menu.locator("button:visible svg")).toHaveCount(8);
  await expect(menu.locator('[data-field-action="details"]')).toBeVisible();
  await expect(menu.locator('[data-field-action="move"]')).toBeVisible();
  await expect(menu.locator('[data-field-action="unlink"]')).toBeHidden();
  await page.setViewportSize({ width: 196, height: 640 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  await expect(menu.getByText("Copy field name")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.locator(".stash-key").press("F2");
  const key = page.getByRole("textbox", { name: "Edit key" });
  await expect(key).toBeFocused();
  expect(
    await key.evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe("none");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await key.fill("changed");
  await key.press("Tab");
  const value = page.getByRole("textbox", { name: "Edit value" });
  await expect(value).toBeFocused();
  await value.fill("new value");
  await value.press("Enter");
  await expect(page.locator(".stash-key")).toHaveText("changed");
  await expect(page.locator(".stash-value")).toHaveText("new value");
  await page.locator(".stash-key").press("F2");
  await key.fill("duplicate");
  await key.press("Enter");
  const warning = page.locator(".pair-editor .delete-confirmation");
  await expect(warning).toBeVisible();
  const focusEdge = await key.evaluate((input) => {
    const style = getComputedStyle(input);
    return (
      input.getBoundingClientRect().bottom +
      parseFloat(style.outlineOffset) +
      parseFloat(style.outlineWidth)
    );
  });
  expect(
    await warning.evaluate((item) => item.getBoundingClientRect().top),
  ).toBeGreaterThan(focusEdge);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  const discard = warning.getByRole("button", { name: "Discard change" });
  await expect(discard).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    warning.getByRole("button", { name: "Delete this pair" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#stash-pair-error")).toContainText(
    "Could not confirm",
  );
  await expect(warning).toHaveAccessibleName(messages.editDuplicate.message);
  await expect(discard).toBeFocused();
  await expect(
    warning.getByRole("button", { name: "Delete this pair" }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(warning).toHaveCount(0);
  await expect(page.locator(".stash-pairs li")).toBeFocused();
  await expect(page.locator(".stash-key")).toHaveText("changed");
});

test("views preserve a draft on failure and converge after a successful edit", async ({
  context,
}) => {
  test.setTimeout(60_000);
  await context.addInitScript((strings) => {
    const initial = {
      activeId: "00000000-0000-0000-0000-000000000001",
      stashes: [
        {
          id: "00000000-0000-0000-0000-000000000001",
          number: 1,
          lastActivityAt: "2026-01-01T00:00:00Z",
          captureCount: 1,
          pairs: [
            {
              key: "field",
              value: "value",
              seq: 1,
              position: 1,
              captureTimestamp: "2026-01-01T00:00:00Z",
              sourceUrl: "",
              pageTitle: "",
              captureMethod: "selection",
            },
          ],
        },
      ],
    };
    const listeners = new Set<(message: { type: string }) => void>();
    const notify = () =>
      listeners.forEach((listener) => listener({ type: "stash-changed" }));
    addEventListener("storage", notify);
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      storage: { onChanged: { addListener() {} } },
      permissions: {
        onAdded: { addListener() {} },
        onRemoved: { addListener() {} },
      },
      runtime: {
        onMessage: {
          addListener: (listener: (message: { type: string }) => void) =>
            listeners.add(listener),
          removeListener: (listener: (message: { type: string }) => void) =>
            listeners.delete(listener),
        },
        sendMessage: (request: {
          type: string;
          edit?: { key: string; value: string };
        }) => {
          if (request.type === "activation-list") return Promise.resolve([]);
          const state =
            JSON.parse(localStorage.getItem("editing-test-state") ?? "null") ??
            initial;
          if (request.type === "stash-edit" && request.edit) {
            if (sessionStorage.getItem("fail-edit") === "yes")
              return Promise.reject(new Error("fixture failure"));
            Object.assign(state.stashes[0].pairs[0], request.edit);
            localStorage.setItem("editing-test-state", JSON.stringify(state));
            notify();
            return Promise.resolve({ state, status: "Saved" });
          }
          return Promise.resolve({ state });
        },
      },
    });
  }, messages);
  const first = await context.newPage();
  const second = await context.newPage();
  await openStashSidebar(first);
  await openStashSidebar(second);
  await first.evaluate(() => sessionStorage.setItem("fail-edit", "yes"));
  await first.getByRole("button", { name: "Field actions" }).click();
  await first.getByRole("button", { name: "Edit key" }).click();
  const input = first.getByRole("textbox", { name: "Edit key" });
  await input.fill("changed");
  await input.press("Enter");
  await expect(
    first.getByRole("alert").filter({ hasText: "Could not confirm" }),
  ).toBeVisible();
  await expect(input).toHaveValue("changed");
  await first.evaluate(() => sessionStorage.removeItem("fail-edit"));
  await input.press("Enter");
  await expect(first.locator(".stash-key")).toHaveText("changed");
  await expect(second.locator(".stash-key")).toHaveText("changed");
});
