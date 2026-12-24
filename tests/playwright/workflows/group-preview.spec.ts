// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { preferences } from "./preferences";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("overlapping suggestions update before confirmation", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript((strings) => {
    const stashes = ["example.org", "x.example.org"].map((host, index) => ({
      id: crypto.randomUUID(),
      number: index + 1,
      creationUrl: "https://" + host + "/",
      lastActivityAt: new Date().toISOString(),
      pairs: [],
    }));
    const signal = { addListener() {}, removeListener() {} };
    const store: Record<string, unknown> = {};
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: {
        onChanged: signal,
        local: {
          get: async () => store,
          set: async (values: Record<string, unknown>) =>
            Object.assign(store, values),
        },
      },
      permissions: { onAdded: signal, onRemoved: signal },
      runtime: {
        onMessage: signal,
        async sendMessage({ type }: { type: string }) {
          if (type === "activation-list") return [];
          if (type === "stash-read")
            return { state: { activeId: stashes[0].id, stashes } };
          return null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  await preferences(page, "groups");
  await page.getByText("Suggest groups from saved URLs").click();
  const parent = page.getByRole("checkbox", { name: /^example\.org/ });
  const child = page.getByRole("checkbox", { name: /^x\.example\.org/ });
  await parent.check();
  await expect(parent).toHaveAccessibleName("example.org (2)");
  await child.press("Space");
  await expect(parent).toHaveAccessibleName("example.org (1)");
  await expect(child).toBeFocused();
  await child.uncheck();
  await expect(parent).toHaveAccessibleName("example.org (2)");
  await child.check();
  await expect(parent).toHaveAccessibleName("example.org (1)");
  await expect(page.locator(".group-tabs button")).toHaveCount(1);
  await page.getByText("Create selected groups").click();
  await expect(page.locator(".group-tabs button")).toHaveCount(2);
});
