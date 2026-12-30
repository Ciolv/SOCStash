// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { StashRequest } from "/js/stashes/store.js";
import { preferences, expectModal } from "./preferences";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

const firstId = "00000000-0000-0000-0000-000000000001";
const activeId = "00000000-0000-0000-0000-000000000002";

async function installBrowserFixture(
  context: BrowserContext,
  page: Page,
  minutesOld: number,
  empty = false,
) {
  await context.addInitScript(
    ({ strings }) => {
      const feed = new BroadcastChannel("retention-fixture");
      const listeners = new Set<(message: { type: string }) => void>();
      const changed = { type: "stash-changed" };
      feed.onmessage = () => listeners.forEach((listen) => listen(changed));
      const notify = () => {
        listeners.forEach((listen) => listen(changed));
        feed.postMessage(changed);
      };
      const storage = {
        get: async (key: string) => ({
          [key]: JSON.parse(localStorage.getItem(key) ?? "null"),
        }),
        set: async (values: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(values))
            localStorage.setItem(key, JSON.stringify(value));
        },
      };
      const store = import("/js/stashes/store.js");
      const retention = Promise.all([
        store,
        import("/js/stashes/retention.js"),
      ]).then(([{ dispatch }, { createStashRetention }]) =>
        createStashRetention(storage, dispatch, notify),
      );
      const signal = { addListener: () => undefined };
      Reflect.set(globalThis, "browser", {
        i18n: {
          getMessage: (key: keyof typeof strings) => strings[key].message,
        },
        storage: { local: storage, onChanged: signal },
        permissions: { onAdded: signal, onRemoved: signal },
        runtime: {
          getURL: (path: string) => new URL(path, location.origin).href,
          onMessage: {
            addListener: (listen: (message: { type: string }) => void) =>
              listeners.add(listen),
            removeListener: (listen: (message: { type: string }) => void) =>
              listeners.delete(listen),
          },
          async sendMessage(
            command:
              | StashRequest
              | { type: "activation-list" }
              | { type: "stash-retention"; minutes: number },
          ) {
            if (command.type === "activation-list") return [];
            const handler = await retention;
            return command.type === "stash-retention"
              ? handler.save(command.minutes)
              : handler.run(command);
          },
        },
      });
    },
    { strings: messages },
  );
  await page.route("**/retention-seed", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Retention fixture</title>",
    }),
  );
  await page.goto("/retention-seed");
  await page.evaluate(
    async ({ firstId, activeId, minutesOld, empty }) => {
      const { transact } = await import("/js/stashes/store.js");
      const request = indexedDB.open("socstash-stashes", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("stashState");
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const kept = {
        id: firstId,
        number: 1,
        name: "Keep",
        lastActivityAt: new Date(Date.now() - 150 * 60_000).toISOString(),
        pairs: [],
        captureCount: 0,
      };
      const active = {
        id: activeId,
        number: 2,
        name: "Temporary",
        lastActivityAt: new Date(
          Date.now() - minutesOld * 60_000,
        ).toISOString(),
        pairs: empty
          ? []
          : [
              {
                key: "previous",
                value: "expired",
                seq: 1,
                position: 1,
                captureTimestamp: new Date().toISOString(),
                sourceUrl: "",
                pageTitle: "",
                captureMethod: "selection",
              },
            ],
        captureCount: empty ? 0 : 1,
      };
      const state = { activeId, stashes: [kept, active] };
      await transact(db, () => JSON.stringify({ state, changed: true }), {
        type: "stash-read",
      });
      db.close();
    },
    { firstId, activeId, minutesOld, empty },
  );
}

test("pinning and a shorter setting refresh two 196px views without switching to a survivor", async ({
  context,
  page,
}) => {
  test.setTimeout(60_000);
  await installBrowserFixture(context, page, 30);
  const other = await context.newPage();
  for (const sidebar of [page, other]) {
    await sidebar.setViewportSize({ width: 196, height: 640 });
    await openStashSidebar(sidebar);
    await expect(sidebar.locator(".stash-display-name")).toHaveText([
      "Temporary",
      "Keep",
    ]);
  }

  for (const sidebar of [page, other]) {
    await sidebar.locator("#stash-switcher").click();
    await sidebar
      .locator(".stash-row")
      .filter({ hasText: "Keep" })
      .locator(".stash-menu-toggle")
      .click();
  }
  const pin = page.getByRole("button", { name: "Pin Keep" });
  await pin.press("Space");
  await expect(pin).toBeFocused();
  await expect(other.getByRole("button", { name: "Pin Keep" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(other.locator(".stash-display-name")).toHaveText([
    "Keep",
    "Temporary",
  ]);
  await preferences(page, "retention");
  await page.getByLabel("Expire unpinned stashes after (minutes)").fill("1");
  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.press("Enter");
  const prompt = page.locator("#retention-dialog");
  await expectModal(prompt);
  await expect(prompt).toHaveAccessibleName(/^Shorten retention to 1 minute\?/);
  await page.keyboard.press("Escape");
  await expect(other.locator(".stash-display-name")).toHaveText([
    "Keep",
    "Temporary",
  ]);
  await save.press("Enter");
  await prompt.locator(".destructive-action").click();
  await page.locator("#workspace-back").click();

  for (const sidebar of [page, other]) {
    await expect(sidebar.locator(".stash-display-name")).toHaveText([
      "Keep",
      "Stash 2",
    ]);
    await expect(sidebar.locator("#stash-switcher")).toHaveAccessibleName(
      "Switch stash, active: Stash 2",
    );
    await expect(sidebar.locator(".stash-empty")).toBeVisible();
    const alerts = sidebar.locator(".stash-panel [role=alert]");
    await expect(alerts.first()).toBeAttached();
    await expect(alerts.filter({ hasText: /\S/ })).toHaveCount(0);
    expect(
      await sidebar.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(196);
  }
  await openStashSidebar(other, "reload");
  await preferences(other, "retention");
  await expect(
    other.getByLabel("Expire unpinned stashes after (minutes)"),
  ).toHaveValue("1");
});

for (const mode of ["selection", "detected"] as const) {
  test(`an expired active stash is replaced by the ${mode} capture command before the sidebar opens`, async ({
    context,
    page,
  }) => {
    await installBrowserFixture(context, page, 240);
    const reply = await page.evaluate(async (mode) => {
      const api = Reflect.get(globalThis, "browser");
      const draft = {
        key: "field",
        value: "0007",
        sourceUrl: "fixture",
        pageTitle: "",
      };
      return api.runtime.sendMessage(
        mode === "detected"
          ? { type: "stash-append-detected", detectedDraft: draft }
          : { type: "stash-append", draft },
      );
    }, mode);
    expect(reply).toMatchObject({
      status: "Saved",
      initialized: true,
      stashNumber: 2,
      state: { lastIssuedNumber: 3 },
    });
    await openStashSidebar(page);
    await expect(page.locator(".stash-value")).toHaveText("0007");
    await expect(page.locator(".stash-display-name")).toHaveText([
      "Stash 2",
      "Keep",
    ]);
    await expect(page.locator(`#select-${activeId}`)).toHaveCount(0);
  });
}

test("an idle empty active stash keeps its number and receives the next capture", async ({
  context,
  page,
}) => {
  await installBrowserFixture(context, page, 240, true);
  await openStashSidebar(page);
  await openStashSidebar(page, "reload");
  await expect(page.locator("#stash-switcher")).toHaveAccessibleName(
    "Switch stash, active: Temporary",
  );
  const reply = await page.evaluate(() =>
    Reflect.get(globalThis, "browser").runtime.sendMessage({
      type: "stash-append",
      draft: {
        key: "field",
        value: "after idle",
        sourceUrl: "fixture",
        pageTitle: "",
      },
    }),
  );
  expect(reply).toMatchObject({
    status: "Saved",
    initialized: false,
    stashNumber: 2,
    state: { activeId },
  });
  await expect(page.locator(".stash-value")).toHaveText("after idle");
});

test("stash menus overlay the list and pinning keeps names aligned", async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 580, height: 640 });
  await installBrowserFixture(context, page, 30, true);
  await page.evaluate(async (id) => {
    localStorage.setItem(
      "socstashSettings",
      JSON.stringify({ version: 1, groups: [], mode: "all" }),
    );
    const runtime = Reflect.get(globalThis, "browser").runtime;
    await runtime.sendMessage({ type: "stash-pin", id, pinned: true });
    const { state } = await runtime.sendMessage({ type: "stash-create" });
    await runtime.sendMessage({
      type: "stash-pin",
      id: state.activeId,
      pinned: true,
    });
  }, activeId);
  await openStashSidebar(page);
  await page.locator("#stash-switcher").click();
  const rows = page.locator(".expanded.all .group-rows");
  const aligned = async (selector: string, count: number) => {
    const items = rows.locator(selector);
    await expect(items).toHaveCount(count);
    const starts = await items.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().left),
    );
    expect(new Set(starts).size).toBe(1);
  };
  await aligned(".stash-display-name", 3);
  await aligned(".pin-marker", 2);
  const trigger = rows.locator(".stash-menu-toggle").last();
  await trigger.press("Enter");
  const menu = rows.locator(".stash-menu:visible");
  const remove = menu.locator(".stash-delete");
  await expect(remove).toBeInViewport({ ratio: 1 });
  expect(await rows.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(
    0,
  );
  expect(
    await remove.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(
        document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        ),
      );
    }),
  ).toBe(true);
  await page.setViewportSize({ width: 196, height: 460 });
  await expect(remove).toBeInViewport({ ratio: 1 });
  await aligned(".stash-display-name", 3);
  await aligned(".pin-marker", 2);
  await remove.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(menu).toHaveCount(0);
});

test("the active summary keeps its divider after pinning and unpinning another stash", async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 580, height: 640 });
  await installBrowserFixture(context, page, 30, true);
  await openStashSidebar(page);
  await page.locator("#stash-switcher").click();
  const names = page.locator(".stash-display-name");
  await expect(names).toHaveText(["Temporary", "Keep"]);
  const inactive = page.locator(".stash-row:not(.current)");
  await inactive.locator(".stash-menu-toggle").click();
  const pin = page.getByRole("button", { name: "Pin Keep" });
  const active = page.locator(".current .stash-summary");
  for (const pinned of [true, false]) {
    await page.emulateMedia({ colorScheme: pinned ? "light" : "dark" });
    await pin.press("Space");
    await expect(pin).toHaveAttribute("aria-pressed", String(pinned));
    await expect(names).toHaveText(["Keep", "Temporary"]);
    await expect(active).toBeVisible();
    await expect(active).toHaveCSS("border-top-width", "1px");
    await expect(active).toHaveCSS("border-top-style", "solid");
    await expect(active).toHaveCSS(
      "border-top-color",
      await inactive.evaluate((row) => getComputedStyle(row).borderTopColor),
    );
  }
});
