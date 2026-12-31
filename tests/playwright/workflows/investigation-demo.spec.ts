// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, loadScript, test } from "./coverage-fixture";
import { installBackground } from "./kibana-background";
import { demoPage } from "../../manual/investigation.mjs";

test.beforeEach(async ({ page }) => {
  // Keep the Blazor host for background dispatch. Match only demo documents.
  await page.route(/\/(?:capture-demo\.html|app\/.*)$/u, (route) => {
    const body = demoPage(new URL(route.request().url()));
    return body
      ? route.fulfill({ contentType: "text/html", body })
      : route.abort();
  });
  await page.route("**/demo.css", (route) =>
    route.fulfill({ path: "tests/manual/demo.css" }),
  );
  await page.goto("/capture-demo.html");
});

async function enable(page: Page) {
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
}

test("edit a training field and capture a displayed result on each route", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.getByLabel("Source IP").fill("192.0.2.93");
  for (const [view, field] of [
    ["", "Source IP: 192.0.2.93"],
    ["Discover", "host.name: web-01"],
    ["Timeline", "host.name: web-01"],
    ["Alerts", "host.name: web-01"],
    ["Sign-in spike", "host.name: web-01"],
  ]) {
    if (view) await page.getByRole("link", { name: view, exact: true }).click();
    if (view === "Sign-in spike")
      await page.getByRole("link", { name: "Attachments" }).click();
    await installBackground(page);
    await enable(page);
    await page.keyboard.press("Control+Shift+Space");
    await expect(
      page.getByRole("button", { name: field, exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
  }
});

test("capture typed fields and link a shared user across both case alerts", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page
    .getByRole("link", { name: "Sign-in spike", exact: true })
    .press("Enter");
  const root = page.url();
  await page.getByRole("link", { name: "Open web-01" }).click();
  const firstUrl = page.url();
  await installBackground(page);
  await page.evaluate(async () => {
    const { dispatch } = await import("/js/stashes/store.js");
    await dispatch({ type: "stash-create", creationUrl: location.href });
  });
  const read = () =>
    page.evaluate(async () => {
      const { peekStoredState } = await import("/js/stashes/store.js");
      return JSON.parse(await peekStoredState()).stashes[0];
    });
  await enable(page);
  for (const [i, key] of ["user.name", "delta", "ok"].entries()) {
    await page
      .locator(`[data-test-subj="event-field-${key}"]`)
      .click({ modifiers: ["Control"] });
    await expect.poll(async () => (await read()).pairs).toHaveLength(i + 1);
  }
  await page.getByRole("link", { name: "Back to activity" }).click();
  await page.getByRole("link", { name: "Attachments" }).click();
  await page.getByRole("link", { name: "Open web-02" }).click();
  await installBackground(page);
  await enable(page);
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "user.name: a.chen" }).press("Enter");
  // The new document must start the Wasm dispatcher before it can persist this capture.
  await expect
    .poll(async () => (await read()).subStashes, { timeout: 15_000 })
    .toHaveLength(2);
  const stash = await read();
  expect(stash.creationUrl).toBe(root);
  expect(stash.pairs).toMatchObject([
    {
      key: "user.name",
      trace: {
        members: stash.subStashes.map((s: { id: string }) => s.id),
        sources: [{ sourceUrl: firstUrl }, { sourceUrl: page.url() }],
      },
    },
    { key: "delta", declaredType: { category: "number" } },
    { key: "ok", declaredType: { category: "boolean" } },
  ]);
  await page.getByRole("link", { name: "New device", exact: true }).click();
  expect(page.url()).not.toBe(root);
  await page.goto(root);
  await expect(page).toHaveTitle("Sign-in spike - Cases - Security - Kibana");
});
