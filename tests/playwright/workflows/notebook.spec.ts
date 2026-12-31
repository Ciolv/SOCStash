// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expectModal } from "./preferences";
import { controlOffset, expectBesideCaret } from "./completion";
import { expect, test } from "@playwright/test";
import { observeClipboard, sidebarFixture } from "./sidebar-fixture";
import { openStashSidebar } from "./stash-sidebar";

test("notebook binds picker, typed values and undo to original sequences across deletion and restart", async ({
  context,
}) => {
  test.setTimeout(120_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  for (const [key, value] of [
    ["user.name", "analyst"],
    ["host.name", "server-02"],
    ["host.name", "server-03"],
  ] as const) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: "https://fixture.test/",
        pageTitle: "Fixture",
      },
    });
  }
  const page = await fixture.open(850);
  const notes = page.locator(".notebook-panel");
  const field = notes.locator("#notebook");
  const title = notes.getByRole("button", { name: "Notes", exact: true });
  page.setDefaultTimeout(15000);
  await expect(title).toHaveAttribute("aria-expanded", "true");
  await title.press("Enter");
  await expect(field).toBeHidden();
  await expect(notes.getByRole("button")).toHaveCount(1);
  await title.press("Space");
  await field.fill("# Triage\nHost {{hos");
  await page.getByRole("option", { name: "2. host.name = server-02" }).click();
  await expect(field).toBeFocused();
  const base = "# Triage\nHost {{host.name#2}}";
  await expect(field).toHaveValue(base);
  await field.pressSequentially(" contacted server-03 ");
  const typed = base + " contacted {{host.name#3}} ";
  await expect(field).toHaveValue(typed);
  await field.press("Control+z");
  await expect(field).toHaveValue(base + " contacted server-03 ");
  await field.press("Control+y");
  await expect(field).toHaveValue(typed);
  await field.press("End");
  await field.pressSequentially("during triage.");
  await page.setViewportSize({ width: 380, height: 920 });
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await field.press("Enter");
  await field.pressSequentially("Source: ");
  const picker = notes.getByRole("button", { name: "Insert a captured value" });
  await picker.press("Enter");
  const values = notes.getByRole("list", { name: "Insert a captured value" });
  await expect(values.getByRole("listitem")).toHaveCount(3);
  await expect(values.locator("button svg.symbolic")).toHaveCount(3);
  await page.keyboard.press("Tab");
  await expect(values.getByRole("button").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(picker).toBeFocused();
  await expect(values).toHaveCount(0);
  await picker.click();
  await notes.getByRole("button", { name: "2. host.name = server-02" }).click();
  await field.pressSequentially(" **isolated** <img>");
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await page.setViewportSize({ width: 196, height: 850 });
  await page.emulateMedia({ colorScheme: "dark" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(196);
  await notes.getByRole("button", { name: "Preview" }).click();
  await expect(notes.locator("h3")).toHaveText("Triage");
  await expect(notes.locator("strong")).toHaveText("isolated");
  await expect(notes.locator("img")).toHaveCount(0);
  await notes.getByRole("button", { name: "Copy Markdown" }).click();
  await expect
    .poll(() => copies.at(-1))
    .toBe(
      "# Triage\nHost server-02 contacted server-03 during triage.\nSource: server-02 **isolated** <img>",
    );
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await openStashSidebar(page, "reload");
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(
    typed + "during triage.\nSource: {{host.name#2}} **isolated** <img>",
  );
  const rows = page.locator(".stash-pairs li");
  await rows.first().press("Delete");
  await expect(field).toHaveValue(/Host \{\{host.name#1\}\}/u);
  await rows.first().press("Delete");
  await expect(page.locator("#note-warning")).toHaveText(
    "Your notes refer to field host.name #1. Removing it breaks those references.",
  );
  await expectModal(page.locator("#reference-dialog"));
  await page.locator("#cancel-referenced").click();
  await expect(rows).toHaveCount(2);
  await rows.first().press("Delete");
  await page.locator("#remove-referenced").click();
  await expect(rows).toHaveCount(1);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeDisabled();
  await page
    .locator(".undo-toast")
    .filter({ hasText: "Deleted host.name:" })
    .getByRole("button", { name: "Undo", exact: true })
    .press("Enter");
  await expect(rows).toHaveCount(2);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeEnabled();
  await page.locator(".stash-header .stash-menu-toggle").click();
  await page.locator(".stash-clear").press("Enter");
  const confirm = page.locator(".clear-confirmation");
  await expectModal(confirm);
  await expect(confirm).toHaveAccessibleDescription(
    "The notes refer to captured fields. Clearing all fields breaks those references.",
  );
  await confirm.getByRole("button", { name: "Clear all pairs" }).click();
  await expect(rows).toHaveCount(0);
  await expect(
    notes.getByRole("button", { name: "Copy Markdown" }),
  ).toBeDisabled();
});

test("Notes keeps header actions beside the disclosure and fits short workspaces", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  for (const [key, value] of [
    ["source.ip", "192.0.2.42"],
    ["host.name", "web-01"],
  ]) {
    await fixture.send({
      type: "stash-append",
      draft: {
        key,
        value,
        sourceUrl: "https://fixture.test/",
        pageTitle: "Fixture",
      },
    });
  }
  const page = await fixture.open();
  const notes = page.locator(".notebook-panel");
  const field = notes.getByLabel("Markdown notes");
  await expect(field).toBeVisible();
  await expect(
    page.locator(".outcome-panel + .notebook-panel + .bookmark-panel"),
  ).toBeVisible();
  const preview = notes.getByRole("button", { name: "Preview" });
  const copy = notes.getByRole("button", { name: "Copy Markdown" });
  await expect(copy).toBeDisabled();
  for (const [width, height, colorScheme] of [
    [196, 340, "dark"],
    [320, 660, "light"],
    [900, 530, "dark"],
  ] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height });
    await preview.scrollIntoViewIfNeeded();
    const [toggle, eye, clipboard] = await notes
      .locator(".note-header button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().toJSON()),
      );
    const body = await notes.locator("#note-body").boundingBox();
    expect(toggle.bottom).toBeLessThanOrEqual(body!.y);
    await expect(notes).toHaveCSS("border-top-style", "none");
    await expect(notes.locator("#note-body")).toHaveCSS(
      "border-top-style",
      "solid",
    );
    expect(toggle.right).toBeLessThanOrEqual(eye.left);
    expect(eye.right).toBeLessThanOrEqual(clipboard.left);
    expect(Math.abs(toggle.y - eye.y)).toBeLessThan(2);
    expect(Math.abs(clipboard.y - eye.y)).toBeLessThan(2);
    expect(clipboard.width).toBeGreaterThanOrEqual(24);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    expect(
      await page
        .locator("main.activation")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    const order = await page
      .locator(".outcome-panel, .notebook-panel, .bookmark-panel")
      .evaluateAll((panels) =>
        panels.map((panel) => panel.getBoundingClientRect().toJSON()),
      );
    expect(order[0].bottom).toBeLessThanOrEqual(order[1].top);
    expect(order[1].bottom).toBeLessThanOrEqual(order[2].top);
    await preview.press("Enter");
    await notes.getByRole("button", { name: "Edit notes" }).press("Enter");
    await expect(field).toBeVisible();
  }
});

test("Notes keeps typed suggestions at the caret without moving the toolbar", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  await fixture.send({
    type: "stash-append",
    draft: {
      key: "source.ip",
      value: "192.0.2.42",
      sourceUrl: "https://fixture.test/",
      pageTitle: "Fixture",
    },
  });
  await fixture.send({
    type: "stash-append",
    draft: {
      key: "host.name",
      value: "web-01",
      sourceUrl: "https://fixture.test/",
      pageTitle: "Fixture",
    },
  });
  const page = await fixture.open(900);
  await page.setViewportSize({ width: 540, height: 900 });
  const notes = page.locator(".notebook-panel");
  const field = notes.locator("#notebook");
  const list = page.locator("#note-matches");
  const actions = notes.locator(".note-actions");
  await field.fill("Source: ");
  await notes.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const offset = await controlOffset(field, actions);
  await field.pressSequentially("{{");
  await expectBesideCaret(field, list);
  await expect(list.getByRole("option")).toHaveCount(9);
  await expect(list.getByRole("option").first()).toHaveText(
    "1. source.ip = 192.0.2.42",
  );
  expect(await controlOffset(field, actions)).toEqual(offset);
  await field.press("Escape");
  await expect(list).toBeHidden();
  await expect(field).toHaveValue("Source: {{");
  await field.pressSequentially("s");
  await expect(list).toBeVisible();
  await field.press("ArrowLeft");
  await expect(list).toBeHidden();
  await field.press("End");
  await field.pressSequentially("ou");
  await expect(list.getByRole("option")).toHaveCount(1);
  await field.press("ArrowDown");
  await expect(field).toHaveAttribute("aria-activedescendant", /.+/);
  await field.press("Enter");
  await expect(field).toHaveValue("Source: {{source.ip#1}}");
  await expect(field).toBeFocused();
  await expect(list).toBeHidden();
  await field.press("Control+z");
  await expect(field).toHaveValue("Source: {{sou");
  await page.setViewportSize({ width: 196, height: 390 });
  await page.emulateMedia({ colorScheme: "dark" });
  const lead = "Observed repeated activity. ".repeat(18) + "\n";
  await field.fill(lead);
  await field.press("Control+End");
  await field.pressSequentially("{{ho");
  await expectBesideCaret(field, list, "wrapped");
  await field.evaluate((el) => el.scrollIntoView({ block: "end" }));
  await expectBesideCaret(field, list, "above");
  await list.getByRole("option", { name: /host.name/ }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(lead + "{{host.name#2}}");
});

test("Notes warns about the inspected stash and wraps the literal field name", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const key = "geo.dest.<b>untrusted</b>.extended.field";
  const { state } = await fixture.send({
    type: "stash-append",
    draft: {
      key,
      value: "private",
      sourceUrl: "https://fixture.test/",
      pageTitle: "Fixture",
    },
  });
  const source = `{{${key}#1}}`;
  await fixture.send({
    type: "stash-note",
    id: state.activeId,
    noteVersion: 0,
    notes: {
      source,
      references: [{ start: 0, length: source.length, seq: 1 }],
    },
  });
  await fixture.send({ type: "stash-create" });
  const page = await fixture.open(900);
  await page.locator("#stash-switcher").click();
  await page
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  const row = page.locator(".stash-row .stash-pairs li").first();
  await row.press("Delete");
  const warning = page.locator("#note-warning");
  await expectModal(page.locator("#reference-dialog"));
  await expect(warning.locator("svg.symbolic")).toBeVisible();
  await expect(warning).toHaveText(
    `The notes in Stash 1 refer to field ${key} #1. Removing it breaks those references.`,
  );
  expect(
    await warning.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth &&
        el.getBoundingClientRect().right <= innerWidth,
    ),
  ).toBe(true);
  await fixture.send({
    type: "stash-rename",
    id: state.activeId,
    rename: { expectedName: null, name: "Case 734" },
  });
  await expect(warning).toHaveText(
    `The notes in Case 734 refer to field ${key} #1. Removing it breaks those references.`,
  );
  await page.locator("#cancel-referenced").press("Escape");
  await expect(warning).toBeHidden();
  await expect(row).toBeFocused();
});

test("Notes suggests live placeholders without captures and distinguishes same-name fields", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  const { state } = await fixture.send({ type: "stash-create" });
  const page = await fixture.open(900);
  const notes = page.locator(".notebook-panel");
  const field = notes.locator("#notebook");
  const list = notes.getByRole("listbox", {
    name: "Captured values and special placeholders",
  });
  const options = list.getByRole("option");
  await notes.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await field.pressSequentially("{{");
  await expectBesideCaret(field, list);
  await expect(options).toHaveCount(7);
  for (const token of [
    "stash.name",
    "stash.url",
    "alert.name",
    "bookmarks",
    "date",
    "datetime",
    "substash.names",
  ]) {
    await expect(options.filter({ hasText: `{{${token}}}` })).toHaveCount(1);
  }
  await expect(options.filter({ hasText: "{{notes}}" })).toHaveCount(0);
  const url = options.filter({ hasText: "{{stash.url}}" });
  await expect(url.locator("small")).toHaveText("Stash creation URL");
  await field.press("ArrowDown");
  await url.hover();
  await expect(url).toHaveAttribute("aria-selected", "true");
  await expect(options.first()).toHaveAttribute("aria-selected", "false");
  await expect(field).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("{{stash.url}}");
  await expect(list).toBeHidden();
  await field.fill("");
  await field.pressSequentially("{{STASH.N");
  await expect(options).toHaveCount(2);
  await field.press("ArrowDown");
  await field.press("Enter");
  await expect(field).toHaveValue("{{stash.name}}");
  await expect(field).toBeFocused();
  await field.press("Control+z");
  await expect(field).toHaveValue("{{STASH.N");
  await field.press("Control+y");
  await expect(field).toHaveValue("{{stash.name}}");
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await fixture.capture("stash.name", "https://fixture.test/");
  await expect(page.locator(".stash-pairs li")).toHaveCount(1);
  await field.press("Control+End");
  await field.pressSequentially(" / {{stash.n");
  await expect(options).toHaveCount(3);
  await expect(options.first()).toHaveText("1. stash.name = fixture-value");
  await expect(options.nth(1)).toContainText("{{stash.name}}");
  await options.first().click();
  await field.pressSequentially(" / {{}}");
  await field.press("ArrowLeft");
  await field.press("ArrowLeft");
  await field.pressSequentially("stash.n");
  await options.filter({ hasText: "{{stash.name}}" }).click();
  await expect(field).toBeFocused();
  const source = "{{stash.name}} / {{stash.name#1}} / {{stash.name}}";
  await expect(field).toHaveValue(source);
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await fixture.send({
    type: "stash-rename",
    id: state.activeId,
    rename: { expectedName: null, name: "Case 734" },
  });
  await openStashSidebar(page, "reload");
  await expect(field).toHaveValue(source);
  await notes.getByRole("button", { name: "Preview" }).click();
  const result = "Case 734 / fixture-value / Case 734";
  await expect(notes).toContainText(result);
  await notes.getByRole("button", { name: "Copy Markdown" }).click();
  await expect.poll(() => copies.at(-1)).toBe(result);
});

test("failed Markdown copy offers selectable recovery without changing Notes", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await observeClipboard(context, () => true);
  const page = await fixture.open();
  const notes = page.locator(".notebook-panel");
  const source = notes.locator("#notebook");
  const copy = notes.getByRole("button", { name: "Copy Markdown" });
  const manual = notes.getByLabel("Select and copy manually");
  const text = "# Triage\nRead the evidence.";
  await source.fill(text);
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await notes.getByRole("button", { name: "Preview" }).click();
  await copy.press("Enter");
  await expect(
    page.locator(".toast").filter({ hasText: "Copy failed" }),
  ).toBeVisible();
  await expect(manual).toHaveValue(text);
  await expect(manual).toHaveAttribute("readonly", "");
  await manual.press("Control+a");
  expect(
    await manual.evaluate(
      (input: HTMLTextAreaElement) => input.selectionEnd - input.selectionStart,
    ),
  ).toBe(text.length);
  for (const width of [610, 990, 196]) {
    await page.emulateMedia({ colorScheme: width === 196 ? "dark" : "light" });
    await page.setViewportSize({ width, height: 800 });
    expect(await notes.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  }
  await page.keyboard.press("Tab");
  const close = notes.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  await close.press("Enter");
  await expect(copy).toBeFocused();
  await expect(manual).toHaveCount(0);
  await notes.getByRole("button", { name: "Edit notes", exact: true }).click();
  await expect(source).toHaveValue(text);
  await copy.click();
  await expect(manual).toHaveValue(text);
  await source.fill("Updated");
  await expect(manual).toHaveCount(0);
});

test("failed Notes writes keep a visible retry beside the draft", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const page = await fixture.open();
  await page.evaluate(() => {
    const { runtime } = Reflect.get(globalThis, "browser");
    const send = runtime.sendMessage;
    runtime.sendMessage = (data: { type: string }) => {
      if (data.type !== "stash-note") return send(data);
      runtime.sendMessage = send;
      return Promise.reject(new Error("Fixture write failure"));
    };
  });
  const notes = page.locator(".notebook-panel");
  await notes.locator("#notebook").fill("Unsaved observation");
  const retry = notes.getByRole("button", { name: "Retry save" });
  await expect(retry).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await retry.press("Enter");
  await expect(notes.getByRole("status")).toHaveText("Saved");
  await expect(retry).toHaveCount(0);
  await expect(notes.locator("#notebook")).toHaveValue("Unsaved observation");
});

test("undo asks before replacing a recaptured field referenced by Notes", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const { state } = await fixture.capture("host.name");
  const page = await fixture.open();
  await page.locator(".stash-pairs li").press("Delete");
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  await undo.focus();
  await fixture.capture("host.name");
  const source = "{{host.name#1}}";
  await fixture.send({
    type: "stash-note",
    id: state.activeId,
    noteVersion: 0,
    notes: {
      source,
      references: [{ start: 0, length: source.length, seq: 2 }],
    },
  });
  await expect(page.getByLabel("Markdown notes")).toHaveValue(source);
  await undo.press("Enter");
  const warning = page.locator("#reference-dialog");
  await expectModal(warning);
  await page.keyboard.press("Escape");
  await expect(warning).toBeHidden();
  const after = await fixture.send({ type: "stash-read" });
  expect(after.state.stashes[0].pairs[0].seq).toBe(2);
});

test("Notes accepts the hovered capture after keyboard selection", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await fixture.capture("source.ip");
  await fixture.capture("host.name");
  const page = await fixture.open(900);
  const field = page.locator("#notebook");
  const list = page.locator("#note-matches");
  await field.pressSequentially("{{");
  await field.press("ArrowDown");
  const second = list.getByRole("option", { name: /2\. host\.name/ });
  await second.hover();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("{{");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(1);
  await expect(second).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("{{host.name#2}}");
  await expect(field).toBeFocused();
  await expect(list).toBeHidden();
});
