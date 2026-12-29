// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, test } from "./coverage-fixture";
import {
  expectModal,
  expectFileActions,
  expectTransferNotice,
} from "./preferences";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };
import { readFile } from "node:fs/promises";

test("review, cancel, reject stale changes and publish complete settings together", async ({
  context,
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 196, height: 700 });
  await context.addInitScript((strings) => {
    const signal = { addListener() {}, removeListener() {} };
    const listeners = new Set<(changes: object, area: string) => void>();
    const notify = (changes: object) =>
      listeners.forEach((f) => f(changes, "local"));
    window.addEventListener("storage", (e) => {
      if (e.key === "saved") notify(JSON.parse(e.newValue!));
    });
    const saved = () => JSON.parse(localStorage.getItem("saved") ?? "{}");
    const id = "00000000-0000-0000-0000-000000000001";
    const state = {
      activeId: id,
      stashes: [
        { id, number: 1, lastActivityAt: new Date().toISOString(), pairs: [] },
      ],
    };
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      storage: {
        onChanged: {
          addListener: (f: Parameters<typeof listeners.add>[0]) =>
            listeners.add(f),
        },
        local: {
          get: async () => saved(),
          set: async (values: object) => {
            if ("templateLibrary" in values && sessionStorage.fail)
              throw new Error("quota");
            localStorage.setItem(
              "saved",
              JSON.stringify({ ...saved(), ...values }),
            );
            notify(values);
          },
        },
      },
      permissions: {
        onAdded: signal,
        onRemoved: signal,
        contains: async () => false,
      },
      runtime: {
        onMessage: signal,
        async sendMessage({ type }: { type: string }) {
          if (type === "activation-list") return [];
          return type === "stash-read" ? { state, idleMinutes: 180 } : null;
        },
      },
    });
  }, messages);
  await openStashSidebar(page);
  await page.locator("#application-menu").press("Enter");
  await page.locator("#preferences-open").press("Enter");
  const panel = page.locator(".transfer");
  await expectFileActions(panel, "Import settings");
  const download = async () => {
    const pending = page.waitForEvent("download");
    await panel.getByText("Export settings").click();
    return JSON.parse(await readFile(await (await pending).path(), "utf8"));
  };
  const empty = await download();
  await expectTransferNotice(panel, "Download requested.");
  expect(empty.appearance.toastPosition).toBe("bottom-right");
  expect(empty.templates.templates).toEqual([]);
  expect(empty.statistics).toEqual({
    documentType: "socstash-statistics",
    schemaVersion: 1,
    counts: [],
  });
  expect(empty.outcomes.templates).toEqual([]);
  expect(empty.bookmarkPrompt).toBe(true);
  expect(empty.settings.pools).toEqual([]);
  const file = {
    documentType: "socstash-preferences",
    schemaVersion: 1,
    appearance: { theme: "dark", toastPosition: "top-right" },
    settings: {
      version: 1,
      mode: "horizontal-tabs",
      selected: "operations",
      groups: [
        {
          id: "operations",
          pattern: "siem.example.org",
          alias: "Operations",
          poolId: "elastic",
        },
      ],
      pools: [
        {
          id: "elastic",
          name: "Elastic",
          members: ["kql", "esql"],
          defaultId: "kql",
        },
      ],
      idleMinutes: 180,
      resume: { enabled: true, minutes: 10, hosts: ["lab.example.org"] },
    },
    sites: {
      schemaVersion: 1,
      entries: ["https://siem.example.org/investigations/*"],
    },
    bookmarkPrompt: false,
    outcomes: {
      documentType: "socstash-outcome-templates",
      schemaVersion: 1,
      templates: [
        { name: "Summary", body: "{{notes}}", groups: ["siem.example.org"] },
      ],
    },
    templates: {
      documentType: "socstash-query-templates",
      schemaVersion: 2,
      templates: [
        {
          name: "Endpoint lookup",
          bodies: [
            { languageId: "kql", body: "host.name: {{host}}" },
            {
              languageId: "esql",
              body: "FROM logs | WHERE host.name == {{host}}",
            },
          ],
        },
      ],
    },
  };
  const review = (data: unknown) =>
    panel.locator("input[type=file]").setInputFiles({
      name: "preferences.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  const apply = panel.getByText("Apply settings");
  await review({
    ...file,
    statistics: { ...empty.statistics, schemaVersion: 2 },
  });
  await expect(panel.getByRole("alert")).toContainText(
    "Newer file version at /statistics/schemaVersion",
  );
  await review({
    ...file,
    statistics: { ...empty.statistics, counts: [null] },
  });
  await expect(panel.getByRole("alert")).toContainText(
    "/statistics · Choose a valid",
  );
  await review({ ...file, outcomes: { ...file.outcomes, schemaVersion: 2 } });
  await expect(panel.getByRole("alert")).toContainText(
    "Newer file version at /outcomes/schemaVersion",
  );
  await review({ ...file, outcomes: { ...file.outcomes, templates: null } });
  await expect(panel.getByRole("alert")).toContainText(
    "/outcomes · Choose a valid",
  );
  await review({ ...file, templates: { ...file.templates, schemaVersion: 9 } });
  await expect(panel.getByRole("alert")).toContainText("/templates");
  await review({ ...file, settings: { ...file.settings, pools: [{}] } });
  await expect(panel.getByRole("alert")).toContainText("/settings/pools");
  await review({
    ...file,
    settings: {
      ...file.settings,
      pools: [...file.settings.pools, ...file.settings.pools],
    },
  });
  const alert = panel.getByRole("alert");
  await expect(alert).toContainText("/settings/pools");
  await expect(alert).toContainText(
    "Repeated pool name or ID, with conflicting file entries elastic (1, 2).",
  );
  await expect(apply).toBeHidden();
  await review(file);
  await expect(apply).toBeEnabled();
  await expect(panel).toContainText("Operations (siem.example.org)");
  const preview = panel.getByRole("dialog", { name: "Review changes" });
  const cancel = preview.getByRole("button", { name: "Cancel" });
  await expectModal(preview);
  await page.locator("#application-menu").focus();
  await expect(cancel).toBeFocused();
  await expect(preview.locator("h3 .preference-symbol")).toHaveCount(8);
  await expect(preview.locator(".review-change")).toHaveCount(3);
  await expect(preview).toContainText("Top right");
  const bookmark = preview.locator(".review-line").filter({
    hasText: "Ask for a name when bookmarking",
  });
  await expect(bookmark).toContainText("Active");
  await expect(bookmark).toContainText("Inactive");
  await expect(preview.getByText("Inactive", { exact: true })).toBeVisible();
  for (const width of [196, 574, 940]) {
    await page.setViewportSize({ width, height: 700 });
    expect(
      await preview.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 196, height: 700 });
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();
  await expect(panel.locator("#preferences-file")).toBeFocused();
  expect(await download()).toEqual(empty);
  const second = await context.newPage();
  await openStashSidebar(second);
  await page.bringToFront();
  await review(file);
  await page.evaluate(() => {
    sessionStorage.fail = "yes";
  });
  await apply.click();
  await expect(preview.getByRole("alert")).toContainText("Could not transfer");
  expect(await page.evaluate(() => localStorage.getItem("saved"))).toBeNull();
  await page.evaluate(() => {
    delete sessionStorage.fail;
    localStorage.saved = JSON.stringify({
      ...JSON.parse(localStorage.saved ?? "{}"),
      resumeSettings: { enabled: true, minutes: 10, hosts: ["local.test"] },
    });
  });
  await apply.click();
  await expect(preview).toContainText("Review again");
  await apply.click();
  await expectTransferNotice(panel, "Saved Dark");
  await expect(second.locator("main")).toHaveAttribute("data-theme", "dark");
  const saved = await download();
  expect(saved.appearance).toEqual(file.appearance);
  expect(saved.templates).toEqual(file.templates);
  expect(saved.outcomes).toEqual(file.outcomes);
  expect(saved.bookmarkPrompt).toBe(false);
  expect(saved.settings.resume.hosts).toEqual([
    "local.test",
    "lab.example.org",
  ]);
  expect(saved.sites).toEqual(file.sites);
  expect(saved.settings.pools).toEqual(file.settings.pools);
  await page.evaluate(async () => {
    const { peekStoredState } = await import("/js/stashes/store.js");
    await peekStoredState();
    const id = "00000000-0000-0000-0000-000000000003";
    const old = {
      id,
      number: 3,
      lastActivityAt: new Date(Date.now() - 600000).toISOString(),
      pairs: [],
    };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("socstash-stashes");
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("stashState", "readwrite");
        tx.objectStore("stashState").put(
          JSON.stringify({
            activeId: "00000000-0000-0000-0000-000000000002",
            stashes: [
              old,
              {
                ...old,
                id: "00000000-0000-0000-0000-000000000002",
                number: 2,
                creationUrl: "https://siem.example.org/",
                languageOverrideId: "lucene",
                pinned: true,
              },
            ],
          }),
          "current",
        );
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
    });
  });
  file.settings.idleMinutes = 1;
  file.settings.pools[0].id = "other";
  file.settings.groups[0].poolId = "other";
  file.settings.groups[0].alias = "Discarded";
  file.templates.templates[0].bodies[1].body = "new text";
  // This group will map to the previously saved Operations group on the same pattern.
  const source = "8f609ef7-249e-473f-a9f6-838f2b1ad364";
  file.settings.selected = source;
  file.settings.groups[0].id = source;
  const statistics = {
    ...empty.statistics,
    counts: [
      {
        day: new Date().toISOString().slice(0, 10),
        group: source,
        key: "a".repeat(32),
        query: true,
        automatic: false,
        alert: "Access review",
        total: 4,
        templateName: "Endpoint lookup",
      },
    ],
  };
  await review({ ...file, statistics });
  await expect(preview).toContainText("2 · lucene");
  await expect(apply).toBeDisabled();
  const kept = preview
    .locator("article")
    .filter({ hasText: "Keep existing group" });
  await expect(kept.locator("strong")).toHaveText(
    "Operations (siem.example.org)",
  );
  const expiry = preview
    .locator(".warning")
    .filter({ hasText: "expiring immediately" })
    .getByRole("checkbox");
  const replace = preview.getByLabel("Replace statistics for every group");
  await expect(expiry).toBeVisible();
  await expect(panel.getByLabel("Choose an action")).toHaveValue("");
  await expect(panel).toContainText("Kibana Query Language");
  await expect(panel).not.toContainText("(kql)");
  await panel.getByLabel("Resolve conflict").selectOption("Replace");
  await panel.getByLabel("Choose an action").selectOption("override");
  await expect(panel).toContainText("expiring immediately · 1");
  await expect(apply).toBeDisabled();
  await expiry.check();
  await expect(apply).toBeDisabled();
  await replace.check();
  await expect(apply).toBeEnabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await second.evaluate(async () => {
    const { exchange } = await import("/js/templates/library.js");
    const { library } = await exchange();
    library.items[0].bodies[0].body = "concurrent edit";
    await exchange(library);
  });
  await apply.click();
  await expect(panel).toContainText("concurrent edit");
  await expect(apply).toBeDisabled();
  await panel.getByLabel("Resolve conflict").selectOption("Replace");
  await panel.getByLabel("Choose an action").selectOption("override");
  await expect(replace).not.toBeChecked();
  await replace.check();
  await expect(apply).toBeDisabled();
  await expiry.check();
  await apply.click();
  await expect(apply).toBeHidden();
  const result = await download();
  expect(result.templates).toEqual(file.templates);
  expect(result.statistics.counts[0]).toMatchObject({
    templateName: "Endpoint lookup",
    total: 4,
  });
  expect(result.statistics.counts[0].group).not.toEqual(source);
  expect(result.statistics.counts[0].key).not.toEqual(statistics.counts[0].key);
  await review({ ...result, statistics: empty.statistics });
  await expect(preview).toContainText("clears all saved statistics");
  await expect(apply).toBeDisabled();
  await replace.check();
  await apply.click();
  await expect(apply).toBeHidden();
  expect((await download()).statistics).toEqual(empty.statistics);
});
