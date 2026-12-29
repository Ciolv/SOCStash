// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "@playwright/test";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("narrow sidebars rename by identity and refresh committed labels across views", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const firstId = "00000000-0000-0000-0000-000000000001";
  const secondId = "00000000-0000-0000-0000-000000000002";
  await context.addInitScript(
    ({ strings, firstId, secondId }) => {
      const storageKey = "rename-fixture";
      const seed = {
        activeId: firstId,
        stashes: [
          {
            id: firstId,
            number: 1,
            lastActivityAt: "2026-01-02T00:00:00Z",
            pairs: [
              {
                key: "key",
                value: "0007",
                seq: 1,
                position: 1,
                captureTimestamp: "2026-01-02T00:00:00Z",
                sourceUrl: "fixture",
                pageTitle: "",
                captureMethod: "selection",
              },
            ],
          },
          {
            id: secondId,
            number: 2,
            lastActivityAt: "2026-01-01T00:00:00Z",
            pairs: [],
          },
        ],
      };
      const read = () =>
        JSON.parse(localStorage.getItem(storageKey) ?? JSON.stringify(seed));
      const listeners = new Set<(message: { type: string }) => void>();
      const notify = () =>
        listeners.forEach((listen) => listen({ type: "stash-changed" }));
      globalThis.addEventListener("storage", notify);

      type RenameCommand = {
        type: string;
        id: string;
        name: string;
        expectedName: string | null;
      };
      const connect = () => {
        let reply: (message: { type: string; status: string }) => void;
        let begin: RenameCommand;
        return {
          onMessage: {
            addListener: (listener: typeof reply) => {
              reply = listener;
            },
          },
          onDisconnect: { addListener: () => undefined },
          disconnect: () => undefined,
          postMessage(command: RenameCommand) {
            if (command.type === "begin-rename") {
              begin = command;
              return;
            }
            if (command.type === "rename-input") return;
            let status = "Canceled";
            if (command.type === "save-rename") {
              const state = read();
              const stash = state.stashes.find(
                (item: { id: string }) => item.id === begin.id,
              );
              const name = command.name.trim();
              if ((stash.name ?? null) !== begin.expectedName)
                status = "Conflict";
              else if (name.length > 64 || /[\r\n]/u.test(name))
                status = "InvalidName";
              else {
                status = "Saved";
                stash.name = name || null;
                stash.lastActivityAt = "2026-01-03T00:00:00Z";
                localStorage.setItem(storageKey, JSON.stringify(state));
                notify();
              }
            }
            queueMicrotask(() => reply({ type: "rename-result", status }));
          },
        };
      };

      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text: string) =>
            localStorage.setItem("copied-fixture", text),
        },
      });
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) => strings[key].message,
        },
        storage: { onChanged: { addListener: () => undefined } },
        permissions: {
          onAdded: { addListener: () => undefined },
          onRemoved: { addListener: () => undefined },
        },
        windows: { getCurrent: async () => ({ id: 1 }) },
        runtime: {
          connect,
          onMessage: {
            addListener: (listener: (message: { type: string }) => void) =>
              listeners.add(listener),
            removeListener: (listener: (message: { type: string }) => void) =>
              listeners.delete(listener),
          },
          sendMessage: async ({ type }: { type: string }) => {
            if (type === "activation-list") return [];
            if (type === "stash-read") return { state: read() };
            if (type === "stash-create")
              throw new Error(
                "Creation must not run while the rename is invalid.",
              );
            return null;
          },
        },
      });
    },
    { strings: messages, firstId, secondId },
  );

  const first = await context.newPage();
  const second = await context.newPage();
  for (const page of [first, second]) {
    await page.setViewportSize({ width: 196, height: 640 });
    await openStashSidebar(page);
    const switcher = page.locator("#stash-switcher");
    await expect(switcher).toHaveAttribute("aria-expanded", "false");
    await expect(switcher).toContainText("Stash 1");
    await expect(page.locator(".group-tabs")).toBeHidden();
    for (const width of [196, 610, 990]) {
      await page.setViewportSize({ width, height: 640 });
      const fields = await page.locator(".fields-heading").boundingBox();
      const queries = await page.locator(".query-library").boundingBox();
      expect(fields).not.toBeNull();
      expect(queries).not.toBeNull();
      if (width >= 800) expect(queries!.x).toBeGreaterThan(fields!.x);
      else expect(fields!.y).toBeGreaterThan(queries!.y);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 196, height: 640 });
    await switcher.press("Enter");
    await expect(switcher).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".group-tabs")).toBeVisible();
    const actions = page.locator(".stash-header .stash-menu-toggle");
    await actions.press("Enter");
    await expect(page.locator(".stash-header .stash-menu")).toBeVisible();
    await actions.press("Escape");
    await expect(actions).toBeFocused();
    await expect(page.locator(".stash-header .stash-menu")).toBeHidden();
    await actions.click();
    await page.mouse.click(2, 2);
    await expect(actions).toHaveAttribute("aria-expanded", "false");
    await expect(switcher).toHaveAttribute("aria-expanded", "false");
    await switcher.press("Enter");
    await page.locator(`#inspect-${secondId}`).press("Enter");
    await expect(page.locator(".stash-empty")).toBeVisible();
    await page.locator(`#inspect-${secondId}`).press("Enter");
    await expect(page.locator(`#select-${firstId}`)).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(page.locator(".stash-display-name")).toHaveText([
      "Stash 1",
      "Stash 2",
    ]);
  }

  await first.locator(".stash-row .stash-menu-toggle").press("Enter");
  await first.getByRole("button", { name: "Rename Stash 2" }).press("Enter");
  await second.getByText("Stash 2", { exact: true }).dblclick();
  const draft = first.getByRole("textbox", { name: "Stash name" });
  const competing = second.getByRole("textbox", { name: "Stash name" });
  await expect(draft).toBeFocused();
  await expect(competing).toBeFocused();
  await draft.fill("<Incident {2}>");
  await draft.press("Enter");
  await expect(first.locator(".stash-row .stash-menu-toggle")).toBeFocused();
  await expect(first.locator(".stash-display-name").first()).toHaveText(
    "<Incident {2}>",
  );
  await competing.fill("stale draft");
  await competing.press("Enter");
  await expect(second.getByText(/The stash name changed/)).toBeVisible();
  await expect(competing).toHaveValue("stale draft");
  await competing.press("Escape");
  await expect(second.locator(".stash-display-name").first()).toHaveText(
    "<Incident {2}>",
  );

  await first.locator(".stash-header .stash-menu-toggle").click();
  await first.getByRole("button", { name: "Rename Stash 1" }).click();
  await draft.fill("bad\nname");
  await first.getByRole("button", { name: "New stash" }).click();
  await expect(first.getByText(/Finish or cancel the edit/)).toBeVisible();
  await expect(draft).toHaveValue("bad\nname");
  await expect(draft).toHaveAttribute("aria-invalid", "true");
  await draft.fill("<Incident {2}>");
  await expect(first.locator("#stash-rename-error")).toHaveCount(0);
  await draft.press("Enter");
  await expect(
    second.locator(".stash-display-name").filter({ hasText: "<Incident {2}>" }),
  ).toHaveCount(2);
  await expect(first.locator(`#select-${firstId}`)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await first.getByRole("button", { name: "Copy all pairs" }).press("Enter");
  await expect
    .poll(() => first.evaluate(() => localStorage.getItem("copied-fixture")))
    .toBe("key: 0007");
  expect(
    await first.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
});
