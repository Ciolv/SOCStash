// SPDX-FileCopyrightText: 2026 Ciolv
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import messages from "../../../src/SOCStash.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("the Blazor host renders site management", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Managed sites", exact: true }),
  ).toBeVisible();
});

test("narrow sidebars converge on committed changes and rehydrate when reopened", async ({
  context,
}) => {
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
    await page.goto("/");
    await expect(
      page.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
    ).toContainText("1");
    const sections = page.getByRole("main").getByRole("region");
    await expect(sections.nth(0)).toHaveAccessibleName("Stashes");
    await expect(sections.nth(1)).toHaveAccessibleName("Managed sites");
    const entry = sections.nth(1).getByRole("article", { name: pattern });
    await expect(entry.getByText(pattern, { exact: true })).toBeVisible();
    await expect(entry.getByText("Enabled", { exact: true })).toBeVisible();
    const remove = entry.getByRole("button", {
      name: `${removeLabel}: ${pattern}`,
    });
    await sections
      .nth(1)
      .getByRole("button", { name: "Add site" })
      .press("Tab");
    await expect(remove).toBeFocused();
    const activeRow = page
      .locator(".stash-row")
      .filter({ has: page.locator("[aria-current=true]") });
    const value = activeRow.locator(".stash-value");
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
    await expect(
      page.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
    ).toContainText("2");
    await expect(page.locator(".stash-value")).toHaveCount(0);
  }
  const previous = first.getByRole("button", { name: /^Stash 1\b/ });
  await previous.focus();
  await previous.press("Enter");
  await expect(
    first.locator(".stash-row").first().getByRole("button").first(),
  ).toBeFocused();
  await expect(previous).toBeFocused();
  await expect(previous).toHaveAttribute("aria-current", "true");
  await expect(
    first
      .locator(".stash-row")
      .filter({ has: previous })
      .locator(".stash-value"),
  ).toHaveCount(1);

  await second.close();
  const reopened = await context.newPage();
  await reopened.goto("/");
  await expect(
    reopened.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
  ).toContainText("1");
});
