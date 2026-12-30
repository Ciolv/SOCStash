// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { BrowserContext } from "@playwright/test";
import type { Port } from "/js/activation/firefox.js";
import { expect, test } from "./coverage-fixture";
import { expectModal, preferences } from "./preferences";
import { sidebarFixture } from "./sidebar-fixture";
import { openStashSidebar } from "./stash-sidebar";

const pattern = "siem.example.org";
const url = "https://" + pattern + "/incident";
const body = "# Triage {{date}}\n\n## Findings";
const template = { name: "Incident review", body, groups: [pattern] };

async function setup(context: BrowserContext, configured = false) {
  const fixture = await sidebarFixture(context);
  const items = [
    { name: "General", body: "{{notes}}", groups: [] },
    template,
    { name: "Other", body, groups: ["other.example"] },
    { name: "Evidence", body: "{{user.name}}", groups: [] },
  ];
  const initial = {
    outcomeLibrary: { revision: 1, prompt: true, items },
    socstashSettings: {
      version: 1,
      mode: "all",
      selected: "",
      groups: configured
        ? [{ id: "siem", pattern, defaultTemplate: template.name }]
        : [],
    },
  };
  await context.addInitScript(
    ({ initial, url }) => {
      const api = Reflect.get(globalThis, "browser");
      const saved = () =>
        JSON.parse(localStorage.getItem("saved") ?? "null") ?? initial;
      api.storage.local = {
        get: async () => saved(),
        set: async (data: object) => {
          const updated = { ...saved(), ...data };
          localStorage.setItem("saved", JSON.stringify(updated));
          await Reflect.get(globalThis, "publishSidebarSettings")(updated);
        },
      };
      api.windows = { getCurrent: async () => ({ id: 1 }) };
      api.tabs = { query: async () => [] };
      const send = api.runtime.sendMessage;
      api.runtime.sendMessage = (data: {
        type: string;
        id: string;
        urlEdit: object;
      }) => {
        if (data.type === "stash-url-observe")
          return { url, tabId: 1, windowId: 1, removedCredentials: false };
        if (data.type === "stash-url-set-tab")
          return send({
            type: "stash-url-edit",
            id: data.id,
            urlEdit: { ...data.urlEdit, url },
          });
        if (data.type.startsWith("take-")) return null;
        return send(data);
      };
    },
    { initial, url },
  );
  const { state } = await fixture.send({ type: "stash-create" });
  return { ...fixture, id: state.activeId };
}

test("a conflicting group stays editable until cancellation", async ({
  context,
}) => {
  const fixture = await setup(context, true);
  const page = await fixture.open();
  await preferences(page, "groups");
  const add = page.getByRole("button", { name: "Add group", exact: true });
  const host = page.locator("#group-pattern");
  await add.click();
  await host.fill(pattern);
  await host.press("Enter");
  const error = page.getByText(/This pattern already belongs to/);
  await expect(error).toBeVisible();
  await expect(host).toHaveValue(pattern);
  await page
    .locator(".group-settings form")
    .getByRole("button", { name: "Cancel" })
    .press("Enter");
  await expect(add).toBeFocused();
  await expect(error).toBeHidden();
  await expect(page.locator(".group-settings .group-definition")).toHaveCount(
    1,
  );
  await add.click();
  await expect(host).toHaveValue("");
});

test("a group offers only eligible defaults and initializes Notes once on creation", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await setup(context);
  const page = await fixture.open(830);
  await preferences(page, "groups");
  const add = page.getByRole("button", { name: "Add group", exact: true });
  const host = page.locator("#group-pattern");
  await expect(host).toHaveCount(0);
  await add.press("Enter");
  await expect(host).toBeFocused();
  const selector = page.getByLabel("Default analysis template", {
    exact: true,
  });
  await expect(selector).toHaveValue("");
  await host.fill(pattern);
  await page.locator("#group-alias").fill("Operations");
  await expect(selector.locator("option")).toHaveText([
    "None",
    "General",
    template.name,
  ]);
  await selector.selectOption(template.name);
  await page.getByRole("button", { name: "Save group" }).press("Enter");
  await expect(add).toBeFocused();
  const edit = page.getByRole("button", { name: "Edit group" });
  await edit.click();
  await expect(host).toBeFocused();
  await expect(host).toHaveValue(pattern);
  await expect(selector).toHaveValue(template.name);
  await selector.selectOption("");
  await page
    .locator(".group-settings form")
    .getByRole("button", { name: "Cancel" })
    .click();
  await expect(edit).toBeFocused();
  await edit.click();
  await expect(selector).toHaveValue(template.name);
  await page.close();

  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: url,
  });
  expect(
    state.stashes.find((s) => s.id === state.activeId)?.notes?.source,
  ).toBe(body);
  const reopened = await fixture.open();
  const field = reopened.locator("#notebook");
  await expect(field).toHaveValue(body);
  await field.fill("Kept findings");
  await field.blur();
  await expect
    .poll(
      async () =>
        (await fixture.send({ type: "stash-read" })).state.stashes.find(
          (s) => s.id === state.activeId,
        )?.notes?.source,
    )
    .toBe("Kept findings");
  await fixture.send({ type: "stash-create", creationUrl: url });
  await openStashSidebar(reopened, "reload");
  await expect(field).toHaveValue("Kept findings");
  await expect(reopened.locator("#insert-dialog")).toHaveCount(0);
});

for (const [action, expected, width] of [
  ["Cancel", "Reviewed", 196],
  ["Append", "Reviewed\n\n" + body, 610],
  ["Overwrite", body, 990],
] as const) {
  test(
    "setting a matching URL with existing Notes offers " + action,
    async ({ context }) => {
      test.setTimeout(60_000);
      const fixture = await setup(context, true);
      await fixture.send({
        type: "stash-note",
        id: fixture.id,
        noteVersion: 0,
        notes: { source: "Reviewed", references: [] },
      });
      const page = await fixture.open();
      await page.setViewportSize({ width, height: 740 });
      await page.emulateMedia({
        colorScheme: action === "Append" ? "dark" : "light",
      });
      await page.evaluate(async () => browser.storage.local.set({}));
      await page.locator(".stash-header .stash-menu-toggle").press("Enter");
      await page
        .getByRole("button", { name: "Set from current tab" })
        .press("Enter");
      const dialog = page.locator("#insert-dialog");
      await expectModal(dialog);
      await expect(dialog).toContainText(template.name);
      if (action === "Cancel") await page.keyboard.press("Escape");
      else await dialog.getByRole("button", { name: action }).click();
      await expect(dialog).toBeHidden();
      await expect(page.locator(".stash-url-link")).toHaveText(url);
      await expect(page.locator("#notebook")).toHaveValue(expected);
      const { state } = await fixture.send({ type: "stash-read" });
      expect(
        state.stashes.find((s) => s.id === fixture.id)?.notes?.source,
      ).toBe(expected);
    },
  );
}

test("typing a URL for an inactive stash keeps the active notebook and only prompts on entering the group", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await setup(context, true);
  await fixture.send({
    type: "stash-note",
    id: fixture.id,
    noteVersion: 0,
    notes: { source: "Reviewed", references: [] },
  });
  const { state } = await fixture.send({ type: "stash-create" });
  const page = await fixture.open();
  await page.evaluate(async () => {
    await browser.storage.local.set({});
    // Only the Firefox port transport is simulated. Route edits through the real URL session and dispatcher.
    const { createUrlSessions } = await import("/js/stashes/url-session.js");
    const api = Reflect.get(globalThis, "browser");
    const sessions = createUrlSessions(
      api.runtime.sendMessage,
      api.storage.session,
    );
    api.runtime.connect = ({ name }: { name: string }) => {
      const connection = new MessageChannel();
      const adapt = (port: MessagePort): Port => ({
        name,
        postMessage: (value) => port.postMessage(value),
        onMessage: {
          addListener: (listener) => {
            port.onmessage = (event) => listener(event.data);
          },
        },
        onDisconnect: { addListener() {} },
        disconnect: () => port.close(),
      });
      sessions.connect(adapt(connection.port1));
      return adapt(connection.port2);
    };
  });

  const switcher = page.locator("#stash-switcher");
  const dialog = page.locator("#insert-dialog");
  async function edit(address: string) {
    if ((await switcher.getAttribute("aria-expanded")) === "false")
      await switcher.press("Enter");
    const inspect = page.locator("#inspect-" + fixture.id);
    if ((await inspect.getAttribute("aria-expanded")) === "false")
      await inspect.press("Enter");
    await page.locator("#actions-" + fixture.id).press("Enter");
    await page.getByRole("button", { name: "Edit URL" }).press("Enter");
    const input = page.locator(".stash-url-input");
    await expect(input).toBeFocused();
    await input.fill(address);
    await input.press("Enter");
    await expect(input).toBeHidden();
  }
  await edit(url);
  await expectModal(dialog);
  await dialog.getByRole("button", { name: "Append" }).press("Enter");
  await expect(switcher).toBeFocused();
  await expect(page.locator("#notebook")).toHaveValue("");
  await edit(url + "/more");
  await expect(dialog).toHaveCount(0);
  const saved = (await fixture.send({ type: "stash-read" })).state;
  expect(saved.activeId).toBe(state.activeId);
  expect(saved.stashes.find((s) => s.id === fixture.id)).toMatchObject({
    creationUrl: url + "/more",
    notes: { source: "Reviewed\n\n" + body },
  });
});
