// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import {
  expectDeletion,
  expectFileActions,
  expectSettingsAction,
  preferences,
} from "./preferences";
import { expect, test } from "./coverage-fixture";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("pool assignment, overrides, reset and deletion survive sidebar reads", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.addInitScript((strings) => {
    const signal = { addListener() {}, removeListener() {} };
    const id = "00000000-0000-0000-0000-000000000001";
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      storage: {
        onChanged: signal,
        local: {
          get: async (key: string) => ({
            [key]: JSON.parse(localStorage.getItem(key) ?? "null"),
          }),
          set: async (values: Record<string, unknown>) => {
            if (sessionStorage.failPool) throw new Error("quota");
            for (const [key, value] of Object.entries(values))
              localStorage.setItem(key, JSON.stringify(value));
          },
        },
      },
      permissions: { onAdded: signal, onRemoved: signal },
      runtime: {
        onMessage: signal,
        async sendMessage(command: {
          type: string;
          language: { id: string | null };
        }) {
          if (command.type === "activation-list") return [];
          if (command.type === "stash-language") {
            if (localStorage.getItem("rejectWrites"))
              return { status: "Failed" };
            localStorage.setItem("choice", JSON.stringify(command.language.id));
            return { status: "Saved" };
          }
          if (command.type === "stash-read")
            return {
              state: {
                activeId: id,
                stashes: [
                  {
                    id,
                    number: 1,
                    creationUrl: "https://alpha.example/",
                    pairs: [],
                    lastActivityAt: "2026-01-02T00:00:00Z",
                    languageOverrideId: JSON.parse(
                      localStorage.getItem("choice") ?? "null",
                    ),
                  },
                ],
              },
            };
          return null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  const selector = page.locator("#stash-language");
  await expect(selector).toBeDisabled();
  await preferences(page, "pools");
  await page.locator("#new-pool").click();
  await expect(page.getByText(messages.poolUnavailable.message)).toBeVisible();
  await page.locator("#pool-name").fill("Elastic");
  await page.getByLabel("Lucene", { exact: true }).check();
  await expect(page.locator("#pool-default")).toHaveValue("lucene");
  await page.evaluate(() => (sessionStorage.failPool = "yes"));
  await page.getByRole("button", { name: "Save pool" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText([
    messages.poolFailed.message,
  ]);
  await page.evaluate(() => delete sessionStorage.failPool);
  await page.getByLabel("Kibana Query Language", { exact: true }).check();
  await page.getByLabel("ES|QL", { exact: true }).check();
  await page.getByRole("button", { name: "Save pool" }).click();
  await expect(page.locator(".stash-panel [role=alert]")).toContainText([
    "Choose a default language.",
  ]);
  await page.locator("#pool-default").selectOption("kql");
  await page.getByRole("button", { name: "Save pool" }).click();
  await expect(selector).toBeEnabled();
  await preferences(page, "groups");
  await page.getByRole("button", { name: "Add group", exact: true }).click();
  await page.locator("#group-pattern").fill("alpha.example");
  await page.locator("#group-alias").fill("Operations");
  await page.locator("#group-pool").selectOption({ label: "Elastic" });
  await page.getByRole("button", { name: "Save group" }).click();
  await page.setViewportSize({ width: 196, height: 700 });
  const groups = page.locator(".group-settings");
  const group = groups.locator(".group-definition");
  await expect(group.locator("dt")).toHaveText([
    "Host or URL pattern",
    "Language pool",
  ]);
  await expect(group.locator("dd")).toHaveText(["alpha.example", "Elastic"]);
  await expectSettingsAction(group.getByRole("button", { name: "Edit group" }));
  await expectSettingsAction(
    group.getByRole("button", { name: "Remove group" }),
  );
  await group.getByRole("button", { name: "Remove group" }).click();
  const prompt = group.locator(".delete-confirmation");
  await expectDeletion(prompt);
  await expect(prompt).toContainText("Operations (alpha.example)");
  await prompt.getByRole("button", { name: "Cancel" }).click();
  await expectFileActions(groups, "Import groups");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await page.locator("#workspace-back").click();
  await expect(page.locator("div.language-settings")).toContainText(
    "(inherited)",
  );
  await expect(page.locator("#language-state")).toContainText("Elastic");
  const defaultId = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("socstashSettings")!).pools[0].defaultId,
  );
  const registered = await selector
    .locator(`option[value="${defaultId}"]`)
    .innerText();
  await expect(selector.locator('option[value=""]')).toHaveText(registered);
  await selector.selectOption("lucene");
  await expect(page.locator("div.language-settings")).toContainText(
    "(override)",
  );
  await openStashSidebar(page, "reload");
  await expect(selector).toHaveValue("lucene");
  await selector.selectOption("");
  await expect(page.locator("div.language-settings")).toContainText(
    "(inherited)",
  );
  await preferences(page, "pools");
  const pool = page.locator(".pool-settings .group-definition");
  await expect(pool.locator("dt")).toHaveText([
    "Languages",
    "Default language",
    "Stash groups",
  ]);
  const members = pool.locator("dd").first();
  for (const name of ["Kibana Query Language", "ES|QL", "Lucene"])
    await expect(members.getByText(name, { exact: true })).toBeVisible();
  await expect(pool.locator("dd").nth(1)).toHaveText("Kibana Query Language");
  await expect(pool.locator("dd").last()).toHaveText(
    "Operations (alpha.example)",
  );
  await expectSettingsAction(pool.getByRole("button", { name: "Edit pool" }));
  await expectSettingsAction(pool.getByRole("button", { name: "Delete pool" }));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await page.getByRole("button", { name: "Delete pool" }).click();
  await expect(page.locator("section.language-settings")).toContainText(
    "Operations (alpha.example)",
  );
  const deletion = pool.locator(".delete-confirmation");
  await expectDeletion(deletion);
  await deletion.getByRole("button", { name: "Delete pool" }).click();
  await expect(selector).toBeDisabled();

  await page.evaluate(() => {
    localStorage.setItem("choice", JSON.stringify("kql"));
    localStorage.setItem("rejectWrites", "true");
  });
  await openStashSidebar(page, "reload");
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Could not clear the override for stash 1 (kql)." }),
  ).toBeVisible();
  await expect(selector).toHaveValue("");

  // Pool IDs come from imported documents and can coincide with JavaScript property names.
  await page.evaluate(() => {
    localStorage.removeItem("rejectWrites");
    localStorage.setItem(
      "socstashSettings",
      JSON.stringify({
        version: 1,
        mode: "all",
        selected: "",
        groups: [
          { id: "wide", pattern: "https://*.example/*", poolId: "constructor" },
          { id: "exact", pattern: "alpha.example", poolId: "__proto__" },
        ],
        pools: [
          {
            id: "constructor",
            name: "Other",
            members: ["esql"],
            defaultId: "esql",
          },
          {
            id: "__proto__",
            name: "Assigned",
            members: ["kql", "lucene"],
            defaultId: "lucene",
          },
        ],
      }),
    );
  });
  await openStashSidebar(page, "reload");
  // The pending clear still wins when the new pool makes the old language eligible.
  await expect(selector).toHaveValue("");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("choice")))
    .toBe("null");
  await expect(selector.locator('option[value="esql"]')).toHaveCount(0);
  await selector.selectOption("lucene");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("choice")))
    .toBe('"lucene"');
});
