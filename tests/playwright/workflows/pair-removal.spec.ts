// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expectDeletion } from "./preferences";
import { expect, test, type BrowserContext } from "@playwright/test";
import type {
  CapturedPair,
  StashRequest,
} from "../../../src/SOCStash.Browser.Firefox/scripts/stashes/store.js";
import { openStashSidebar } from "./stash-sidebar";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

const sidebarWidth = 196;

type Snapshot = {
  activeId: string;
  stashes: {
    id: string;
    number: number;
    captureCount: number;
    pairs: CapturedPair[];
  }[];
};

async function sidebarFixture(
  context: BrowserContext,
  missingLabels: (keyof typeof messages)[] = [],
) {
  // Give the real background dispatch its own Wasm runtime and IndexedDB, separate from the Blazor views.
  const background = await context.newPage();
  await background.route("**/pair-removal-adapter", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Removal adapter fixture</title>",
    }),
  );
  await background.goto("/pair-removal-adapter");
  await background.evaluate(() => {
    Object.assign(globalThis, {
      browser: {
        runtime: {
          getURL: (path: string) => new URL(path, location.origin).href,
        },
      },
      changedChannel: new BroadcastChannel("pair-removal"),
    });
  });
  const send = (request: StashRequest) =>
    background.evaluate(async (command) => {
      const { dispatch } = await import("/js/stashes/store.js");
      const reply = await dispatch(command);
      if (reply.changed)
        Reflect.get(globalThis, "changedChannel").postMessage({
          type: "stash-changed",
        });
      return reply as {
        state: Snapshot;
        status?: string;
        creationUrl?: string;
      };
    }, request);

  await context.exposeBinding(
    "sendStashCommand",
    async (_source, request: StashRequest | { type: "activation-list" }) => {
      if (request.type === "activation-list") return [];
      const reply = await send(request);
      return request.type === "stash-url-read" ? reply.creationUrl : reply;
    },
  );
  await context.addInitScript(
    ({ strings, missingLabels }) => {
      const listeners = new Set<(message: { type: string }) => void>();
      const channel = new BroadcastChannel("pair-removal");
      channel.onmessage = ({ data }) =>
        listeners.forEach((listener) => listener(data));
      Object.assign(globalThis, {
        browser: {
          i18n: {
            getMessage: (key: keyof typeof strings) =>
              missingLabels.includes(key) ? "" : (strings[key]?.message ?? ""),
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
            sendMessage: Reflect.get(globalThis, "sendStashCommand"),
          },
        },
      });
    },
    { strings: messages, missingLabels },
  );

  return {
    send,
    capture: (key: string, sourceUrl = "original") =>
      send({
        type: "stash-append",
        draft: { key, value: "fixture-value", sourceUrl, pageTitle: "Fixture" },
      }),
    open: async (height = 640) => {
      const page = await context.newPage();
      await page.setViewportSize({ width: sidebarWidth, height });
      await openStashSidebar(page);
      return page;
    },
  };
}

async function observeClipboard(
  context: BrowserContext,
  rejectWrite = () => false,
) {
  const copies: string[] = [];
  await context.exposeBinding("writePairFixture", (_source, text: string) => {
    copies.push(text);
    if (rejectWrite()) throw new Error("Fixture clipboard denied the write");
  });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: Reflect.get(globalThis, "writePairFixture") },
    });
    document.addEventListener("copy", (event) => {
      if (event.isTrusted) {
        document.documentElement.dataset.nativeCopies = String(
          Number(document.documentElement.dataset.nativeCopies ?? "0") + 1,
        );
      }
    });
  });
  return copies;
}

test("bulk copy follows the active stash without changing committed state", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  let denyClipboard = false;
  const copies = await observeClipboard(context, () => denyClipboard);
  const value = "007\t{field}\nsecond: line, here";
  await fixture.send({
    type: "stash-append",
    draft: {
      key: "field",
      value,
      sourceUrl: "https://fixture.test/",
      pageTitle: "Fixture",
    },
  });
  await fixture.capture("field");

  const sidebar = await fixture.open();
  const bulk = sidebar.getByRole("button", { name: "Copy all pairs" });
  await expect(bulk).toBeVisible();
  const { state: beforeCopy } = await fixture.send({ type: "stash-read" });
  const actions = sidebar.locator(".stash-header .stash-menu-toggle");
  await actions.press("Enter");
  await sidebar.keyboard.press("Tab");
  await expect(
    sidebar.getByRole("button", { name: "Pin Stash 1" }),
  ).toBeFocused();
  await sidebar.keyboard.press("Tab");
  await expect(
    sidebar.getByRole("button", { name: "Rename Stash 1" }),
  ).toBeFocused();
  await sidebar.keyboard.press("Tab");
  await expect(sidebar.getByRole("button", { name: "Edit URL" })).toBeFocused();
  await sidebar.keyboard.press("Escape");
  await expect(actions).toBeFocused();
  await bulk.focus();
  await expect(bulk).toBeFocused();
  await sidebar.keyboard.press("Space");
  const expected = `field: ${value}\nfield: fixture-value`;
  await expect.poll(() => copies.slice()).toEqual([expected]);
  const status = sidebar.locator(".toast-stack .toast p:not([role=alert])");
  await expect(status).toHaveText("Copied 2 pairs.");
  await expect(bulk).toBeFocused();
  expect((await fixture.send({ type: "stash-read" })).state).toEqual(
    beforeCopy,
  );
  expect(
    await sidebar.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);

  await fixture.send({ type: "stash-create" });
  await expect(bulk).toHaveCount(0);
  await sidebar.locator("#stash-switcher").click();
  await sidebar
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  const inspected = sidebar.locator(".stash-row").filter({
    has: sidebar.getByRole("button", { name: "Hide pairs in Stash 1" }),
  });
  const row = inspected.locator(".stash-pairs li").first();
  await expect(row).toBeVisible();
  await expect(
    inspected.getByRole("button", { name: "Copy all pairs" }),
  ).toHaveCount(0);
  await expect(bulk).toHaveCount(0);
  await row.focus();
  await row.locator(".stash-value").evaluate((element) => {
    const range = document.createRange();
    range.setStart(element.firstChild!, 0);
    range.setEnd(element.firstChild!, 3);
    document.getSelection()!.addRange(range);
  });
  await sidebar.keyboard.press("ControlOrMeta+c");
  await expect(sidebar.locator("html")).toHaveAttribute(
    "data-native-copies",
    "1",
  );
  expect(copies).toEqual([expected]);

  await fixture.capture("new");
  await expect(bulk).toBeVisible();
  denyClipboard = true;
  await bulk.press("Enter");
  await expect(sidebar.locator(".pair-copy-error")).toContainText(
    "Could not copy 1 pair.",
  );
  await expect(status).toHaveCount(0, { timeout: 8000 });
  await expect(bulk).toBeFocused();
  expect(copies).toEqual([expected, "new: fixture-value"]);
});

test("keyboard copy preserves the full pair and yields to native copy", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const key = "field";
  const value = "007\t{field}\n" + "long-value-".repeat(36);
  const copies = await observeClipboard(context);
  await fixture.send({
    type: "stash-append",
    draft: {
      key,
      value,
      sourceUrl: "https://fixture.test/",
      pageTitle: "Fixture",
    },
  });
  const primary = await fixture.open();
  const pair = primary.locator(".stash-pairs li");
  await expect(pair).toHaveCount(1);
  const { state: beforeCopy } = await fixture.send({ type: "stash-read" });
  const field = pair.locator(".stash-value");
  expect(
    await field.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  ).toBe(true);

  await pair.press("ControlOrMeta+c");
  await expect.poll(() => copies.slice()).toEqual([`${key}: ${value}`]);
  await expect(pair).toBeFocused();
  const status = primary.locator(".toast-stack .toast p:not([role=alert])");
  await expect(status).toContainText("Copied field: 007");
  await expect(status).toContainText("…");
  expect((await fixture.send({ type: "stash-read" })).state).toEqual(
    beforeCopy,
  );

  await field.evaluate((element) => {
    const range = document.createRange();
    range.setStart(element.firstChild!, 0);
    range.setEnd(element.firstChild!, 3);
    document.getSelection()!.addRange(range);
  });
  await primary.keyboard.press("ControlOrMeta+c");
  const documentRoot = primary.locator("html");
  await expect(documentRoot).toHaveAttribute("data-native-copies", "1");
  await primary.evaluate(() => document.getSelection()?.removeAllRanges());
  await field.press("F2");
  const editor = primary.getByRole("textbox", { name: "Edit value" });
  await expect(editor).toBeFocused();
  await editor.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(0, 3),
  );
  await editor.press("ControlOrMeta+c");
  await expect(documentRoot).toHaveAttribute("data-native-copies", "2");
  await editor.press("Escape");
  await expect(editor).toHaveCount(0);
  expect(copies).toEqual([`${key}: ${value}`]);

  await fixture.send({ type: "stash-create" });
  await primary.locator("#stash-switcher").click();
  await primary
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  const { state: beforeInactiveCopy } = await fixture.send({
    type: "stash-read",
  });
  await pair.press("ControlOrMeta+c");
  await expect
    .poll(() => copies.slice())
    .toEqual(Array(2).fill(`${key}: ${value}`));
  expect((await fixture.send({ type: "stash-read" })).state).toEqual(
    beforeInactiveCopy,
  );
  expect(
    await primary.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);

  await expect(pair.locator(".pair-more")).toBeEnabled();
  await pair.press("Delete");
  await expect(pair).toHaveCount(0);
  await expect(primary.locator(".undo-toast")).toHaveCount(1);
});

test("pointer copy waits 500 ms and discards cancelled or invalidated actions", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  const { state: initial } = await fixture.capture("original");
  const stashId = initial.activeId;
  const sidebar = await fixture.open();
  const key = sidebar.locator(".stash-key");
  const value = sidebar.locator(".stash-value");
  await expect(key).toHaveText("original");
  const now = new Date();
  // Leave time for the Firefox round trip before pausing, even on a busy runner.
  await sidebar.clock.install({ time: new Date(now.getTime() - 10_000) });
  await sidebar.clock.pauseAt(now);
  const firstClick = { button: 0, detail: 1 };

  await key.dispatchEvent("click", firstClick);
  await sidebar.clock.runFor(499);
  expect(copies).toEqual([]);
  await sidebar.clock.runFor(1);
  await expect.poll(() => copies.slice()).toEqual(["original"]);

  await key.dispatchEvent("click", firstClick);
  await sidebar.clock.runFor(499);
  await key.dispatchEvent("pointerdown", { button: 0 });
  await sidebar.clock.runFor(500);
  expect(copies).toHaveLength(1);

  await value.dispatchEvent("click", firstClick);
  const original = initial.stashes[0].pairs[0];
  await fixture.send({
    type: "stash-edit",
    id: stashId,
    edit: {
      seq: original.seq,
      expectedKey: original.key,
      expectedValue: original.value,
      key: "edited",
      value: "latest",
    },
  });
  await expect(value).toHaveText("latest");
  await sidebar.clock.runFor(500);
  expect(copies).toHaveLength(1);

  await key.dispatchEvent("click", firstClick);
  await fixture.send({ type: "stash-create" });
  await expect(key).toHaveCount(0);
  await sidebar.clock.runFor(500);
  expect(copies).toHaveLength(1);

  await sidebar.locator("#stash-switcher").click();
  await sidebar
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  await expect(key).toHaveText("edited");
  await value.dispatchEvent("click", firstClick);
  const { state: beforeRemoval } = await fixture.send({ type: "stash-read" });
  const edited = beforeRemoval.stashes.find((stash) => stash.id === stashId)!
    .pairs[0];
  await fixture.send({ type: "stash-delete", id: stashId, pair: edited });
  await expect(value).toHaveCount(0);
  await sidebar.clock.runFor(500);
  expect(copies).toHaveLength(1);

  await fixture.capture("new");
  await expect(key).toHaveText("new");
  await key.dispatchEvent("click", firstClick);
  await sidebar.evaluate(async () => {
    const url = "/js/stashes/sidebar.js";
    const { unobserve } = await import(url);
    unobserve();
  });
  await sidebar.clock.runFor(500);
  expect(copies).toHaveLength(1);
});

test("pointer gestures copy either field without consuming editing, selection, or controls", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await fixture.capture("field");
  const sidebar = await fixture.open();
  await sidebar.setViewportSize({ width: 235, height: 380 });
  const copied = async (text: string) => {
    const latest = sidebar.locator(".toast-stack .toast").first();
    await expect(latest).toContainText(text);
    await expect(latest).toBeInViewport();
    await expect(sidebar.locator(".toast-announcement")).toHaveText(text);
  };
  const key = sidebar.locator(".stash-key");
  const value = sidebar.locator(".stash-value");
  await key.click();
  await expect.poll(() => copies.slice()).toEqual(["field"]);
  await copied("Copied name: field");
  await value.click();
  await expect.poll(() => copies.slice()).toEqual(["field", "fixture-value"]);
  await copied("Copied value: fixture-value");
  await sidebar.getByRole("button", { name: "Copy pair", exact: true }).click();
  await expect
    .poll(() => copies.slice())
    .toEqual(["field", "fixture-value", "field: fixture-value"]);

  await copied("Copied field: fixture-value.");
  await expect(sidebar.locator(".toast-stack .toast")).toHaveCount(3);
  await sidebar.getByRole("button", { name: "Clear all" }).click();
  await key.dblclick();
  const editor = sidebar.getByRole("textbox", { name: "Edit key" });
  await expect(editor).toBeFocused();
  await editor.press("Escape");
  await expect(editor).toHaveCount(0);

  const point = await value.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const text = range.getBoundingClientRect();
    return {
      start: text.left + 1,
      end: text.right - 1,
      y: text.y + text.height / 2,
    };
  });
  await sidebar.mouse.move(point.start, point.y);
  await sidebar.mouse.down();
  await sidebar.mouse.move(point.end, point.y, { steps: 8 });
  await sidebar.mouse.up();
  expect(
    await sidebar.evaluate(() => document.getSelection()?.toString()),
  ).not.toBe("");
  await sidebar.getByRole("button", { name: "Field actions" }).click();
  await sidebar.getByRole("button", { name: "Edit value" }).click();
  const valueEditor = sidebar.getByRole("textbox", { name: "Edit value" });
  await expect(valueEditor).toBeFocused();
  await valueEditor.press("Escape");
  await expect(valueEditor).toHaveCount(0);
  await sidebar.evaluate(() => document.getSelection()?.removeAllRanges());
  await value.click();
  await expect
    .poll(() => copies.slice())
    .toEqual([
      "field",
      "fixture-value",
      "field: fixture-value",
      "fixture-value",
    ]);
});

test("right-click stays open after release and follows the field click within the sidebar", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await fixture.capture("source.ip");
  const sidebar = await fixture.open(730);
  const menu = sidebar.locator("#pair-actions");
  const value = sidebar.locator(".stash-value");
  // The field can render before its context menu is ready to accept a gesture.
  await expect(sidebar.locator(".pair-more")).toBeEnabled();
  await value.click({ button: "right" });
  await expect(menu).toBeVisible();
  await expect(menu).toBeInViewport({ ratio: 1 });
  await sidebar.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  await sidebar.setViewportSize({ width: 560, height: 980 });
  for (const field of [sidebar.locator(".stash-key"), value]) {
    const { x, y } = await field.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { x: Math.floor(rect.left + 5), y: Math.floor(rect.top + 6) };
    });
    await sidebar.mouse.move(x, y);
    await sidebar.mouse.down({ button: "right" });
    await sidebar.mouse.move(x + 10, y + 2);
    await sidebar.mouse.up({ button: "right" });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox();
    expect(Math.abs(box!.x - x)).toBeLessThanOrEqual(4);
    expect(Math.abs(box!.y - y)).toBeLessThanOrEqual(4);
    await sidebar.mouse.click(2, 2);
    await expect(menu).toBeHidden();
  }
});

test("field actions support focused copy, selection, editing and undo", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await fixture.capture("source.ip");
  const sidebar = await fixture.open();
  const field = sidebar.locator(".stash-value");
  const menu = sidebar.locator("#pair-actions");
  await field.press("Shift+F10");
  await expect(menu.getByText("Copy field name")).toBeFocused();
  await sidebar.keyboard.press("ArrowDown");
  await sidebar.keyboard.press("Enter");
  await expect.poll(() => copies.slice()).toEqual(["fixture-value"]);
  await field.click({ button: "right" });
  await menu.getByText("Edit value").click();
  const editor = sidebar.locator(".edit-field");
  await editor.fill("192.0.2.4");
  await sidebar.getByRole("button", { name: "Save edit" }).click();
  await expect(field).toHaveText("192.0.2.4");
  await field.press("F2");
  await editor.fill("192.0.2.5");
  await sidebar
    .locator(".pair-editor")
    .getByRole("button", { name: "Cancel" })
    .click();
  await expect(field).toHaveText("192.0.2.4");
  await sidebar.locator(".pair-more").click();
  await menu.getByText("Delete pair").click();
  await sidebar.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(field).toHaveText("192.0.2.4");
  expect(copies).toEqual(["fixture-value"]);
});

test("keyboard delete, reordered undo and recapture replacement persist across narrow sidebar views", async ({
  context,
}) => {
  // Allow for startup of the background Wasm runtime and both sidebar documents.
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context, ["pairDelete", "pairUndo"]);
  const keys = ["one", "two", "three", "tail"];
  for (const key of keys) {
    const capture = await fixture.capture(key);
    expect(capture.status, `seed capture: ${key}`).toBe("Saved");
  }
  const observing = await fixture.open();
  await expect(observing.locator(".stash-key")).toHaveText(keys);
  const primary = await fixture.open();
  const pairs = primary.locator(".stash-pairs li");
  const observedPairs = observing.locator(".stash-pairs li");
  await expect(primary.locator(".stash-key")).toHaveText(keys);
  await pairs.first().locator(".pair-more").click();
  await expect(primary.locator('[data-field-action="delete"]')).toHaveText(
    "Delete pair",
  );
  await primary.keyboard.press("Escape");

  await pairs.first().focus();
  for (const [index, key] of ["one", "two", "three"].entries()) {
    const pair = pairs.first();
    await expect(pair.locator(".stash-key")).toHaveText(key);
    await expect(pair.locator(".pair-more")).toBeEnabled();
    await expect(pair).toBeFocused();
    await primary.keyboard.press("Delete");
    // The pair list can refresh before the delete handler adds its undo and moves focus.
    await expect(
      primary.locator(".undo-toast").filter({ hasText: `Deleted ${key}:` }),
    ).toBeVisible();
    await expect(pairs).toHaveCount(3 - index);
  }
  await expect(observedPairs).toHaveCount(1);
  await expect(observing.locator(".undo-toast")).toHaveCount(0);
  await expect(primary.locator(".undo-toast")).toHaveCount(3);
  expect(
    await primary.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);

  await fixture.capture("two", "recaptured");
  await expect(pairs).toHaveCount(2);
  for (const [key, count] of [
    ["two", 2],
    ["one", 3],
    ["three", 4],
  ] as const) {
    const toast = primary
      .locator(".undo-toast")
      .filter({ hasText: `Deleted ${key}:` });
    const undo = toast.getByRole("button", { name: "Undo", exact: true });
    await expect(undo).toHaveText("Undo");
    // Replacing a recaptured pair does not change the count, but its write still has to finish.
    await expect(undo).toBeEnabled();
    await undo.press("Enter");
    await expect(toast).toHaveCount(0);
    await expect(pairs).toHaveCount(count);
  }
  const { state } = await fixture.send({ type: "stash-read" });
  expect(state.stashes[0].captureCount).toBe(5);
  expect(
    state.stashes[0].pairs.map(({ seq, position, sourceUrl }) => [
      seq,
      position,
      sourceUrl,
    ]),
  ).toEqual([
    [1, 1, "original"],
    [2, 2, "original"],
    [3, 3, "original"],
    [4, 4, "original"],
  ]);
  await expect(observing.locator(".stash-key")).toHaveText([
    "one",
    "two",
    "three",
    "tail",
  ]);

  await primary.locator(".stash-header .stash-menu-toggle").click();
  const clear = primary.locator(".stash-clear");
  await expect(clear).toBeEnabled();
  await clear.press("Enter");
  const confirm = primary.getByRole("group", {
    name: "Clear 4 pairs from Stash 1? This cannot be undone.",
  });
  await expectDeletion(confirm);
  const cancel = confirm.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await cancel.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(pairs).toHaveCount(4);
  await clear.press("Enter");
  await confirm.getByRole("button", { name: "Clear all pairs" }).press("Enter");
  await expect(primary.locator(".stash-empty")).toBeVisible();
  await expect(observing.locator(".stash-empty")).toBeVisible();
  await expect(primary.locator(".undo-toast")).toHaveCount(0);
  const { state: cleared } = await fixture.send({ type: "stash-read" });
  expect(cleared.stashes[0]).toMatchObject({
    id: state.activeId,
    captureCount: 5,
    pairs: [],
  });
});

test("inactive stash deletion and toast overflow stay usable without activation or horizontal overflow", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  for (let index = 1; index <= 7; index++) await fixture.capture(`key${index}`);
  const { state } = await fixture.send({ type: "stash-create" });
  const primary = await fixture.open();
  const pairs = primary.locator(".stash-pairs li");
  await primary.locator("#stash-switcher").click();
  await primary
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  await expect(pairs).toHaveCount(7);
  for (let count = 6; count >= 0; count--) {
    const pair = pairs.first();
    await expect(pair.locator(".pair-more")).toBeEnabled();
    await pair.press("Delete");
    await expect(pairs).toHaveCount(count);
    // Pause the five-second expiry while collecting seven real undo entries.
    const toast = primary.locator(".undo-toast").filter({
      hasText: `Deleted key${7 - count}:`,
    });
    await toast.hover();
  }
  await expect(primary.locator(".undo-toast")).toHaveCount(5);
  await primary
    .getByRole("button", { name: "Show all notifications (2)" })
    .press("Enter");
  const expanded = primary.locator(".undo-items-expanded");
  await expect(expanded.locator(".undo-toast")).toHaveCount(7);
  expect(
    await expanded.evaluate((list) => list.scrollHeight > list.clientHeight),
  ).toBe(true);
  expect(
    await primary.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);
  await expect(
    primary.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
  ).toContainText("Stash 2");

  await openStashSidebar(primary, "reload");
  await expect(
    primary.locator(".stash-row:has([aria-current=true]) .stash-display-name"),
  ).toContainText("Stash 2");
  await primary.locator("#stash-switcher").click();
  await primary
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  await expect(pairs).toHaveCount(0);
  await expect(primary.locator(".undo-toast")).toHaveCount(0);
  expect((await fixture.send({ type: "stash-read" })).state.activeId).toBe(
    state.activeId,
  );
});

test("whole-stash confirmation preserves a real field draft until commit", async ({
  context,
}) => {
  const fixture = await sidebarFixture(context);
  await fixture.capture("original");
  const sidebar = await fixture.open();
  const field = sidebar.getByRole("textbox", { name: "Edit key" });
  await sidebar.locator(".stash-key").press("F2");
  await field.fill("unsaved");
  await sidebar.locator(".stash-header .stash-menu-toggle").click();
  const remove = sidebar.getByRole("button", { name: "Delete stash Stash 1" });
  const dialog = sidebar.getByRole("dialog");
  await remove.click();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await expectDeletion(dialog);
  await expect(dialog).toContainText("discard its unsaved edit");
  await sidebar.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("unsaved");
  const { state } = await fixture.send({ type: "stash-read" });
  expect(state.stashes[0].pairs[0].key).toBe("original");

  await sidebar.locator(".stash-header .stash-menu-toggle").click();
  await remove.click();
  await dialog.getByRole("button", { name: "Delete stash" }).press("Enter");
  await expect(field).toHaveCount(0);
  await expect(sidebar.locator("#stash-switcher")).toHaveAccessibleName(
    "Switch stash, active: Stash 2",
  );
});

test("remote whole-stash deletion removes only stale controls from a narrow sidebar", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const copies = await observeClipboard(context);
  await fixture.capture("removed-from-target");
  await fixture.capture("pending-copy");
  const { state: first } = await fixture.send({ type: "stash-read" });
  await fixture.send({ type: "stash-pin", id: first.activeId, pinned: true });
  await fixture.send({ type: "stash-create" });
  await fixture.capture("removed-from-survivor");
  const observer = await fixture.open();
  const initiator = await fixture.open();
  await observer.bringToFront();

  await observer.locator("#stash-switcher").click();
  await observer
    .getByRole("button", { name: "Show pairs in Stash 1" })
    .press("Enter");
  await observer
    .locator(".stash-pairs li")
    .filter({ hasText: "removed-from-survivor" })
    .locator(".pair-more")
    .click();
  await observer
    .getByRole("button", { name: "Delete pair", exact: true })
    .click();
  await expect(observer.locator(".undo-toast")).toHaveCount(1);
  await observer
    .locator(".stash-pairs li")
    .filter({ hasText: "removed-from-target" })
    .locator(".pair-more")
    .click();
  await observer
    .getByRole("button", { name: "Delete pair", exact: true })
    .click();
  await expect(observer.locator(".undo-toast")).toHaveCount(2);

  // Release the real pointer-copy callback only after the remote removal has rendered.
  await observer.evaluate(() => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (callback, delay, ...args) => {
      if (delay === 500 && typeof callback === "function") {
        Object.assign(window, { pendingPairCopy: () => callback(...args) });
        return 0;
      }
      return schedule(callback, delay, ...args);
    };
  });
  await observer.getByText("pending-copy", { exact: true }).click();
  expect(
    await observer.evaluate(
      () => typeof Reflect.get(window, "pendingPairCopy"),
    ),
  ).toBe("function");
  await observer.locator(".stash-row .stash-menu-toggle").click();
  await observer
    .getByRole("button", { name: "Delete stash Stash 1" })
    .press("Enter");
  await expect(
    observer.getByRole("dialog").getByRole("button", { name: "Cancel" }),
  ).toBeFocused();
  expect(
    await observer.locator("html").evaluate((root) => root.scrollWidth),
  ).toBeLessThanOrEqual(sidebarWidth);

  await initiator.bringToFront();
  await initiator.locator("#stash-switcher").click();
  await initiator.locator(".stash-row .stash-menu-toggle").click();
  await initiator
    .getByRole("button", { name: "Delete stash Stash 1" })
    .press("Space");
  await initiator
    .getByRole("dialog")
    .getByRole("button", { name: "Delete stash" })
    .press("Enter");
  await expect(initiator.getByRole("dialog")).toHaveCount(0);
  await observer.bringToFront();
  await expect(observer.getByRole("dialog")).toHaveCount(0);
  await expect(
    observer.getByRole("button", { name: "New stash" }),
  ).toBeFocused();
  await expect(
    observer.getByText("This stash is no longer available."),
  ).toBeVisible();
  await expect(observer.locator(".undo-toast")).toHaveText([
    /removed-from-survivor/,
  ]);
  await observer.evaluate(() => Reflect.get(window, "pendingPairCopy")());
  expect(copies).toEqual([]);
  await observer
    .getByRole("button", { name: "Undo", exact: true })
    .press("Enter");
  await expect(
    observer.getByText("removed-from-survivor", { exact: true }),
  ).toBeVisible();
  await expect(
    initiator.getByRole("button", { name: "Delete stash Stash 1" }),
  ).toHaveCount(0);
});

test("the narrow sidebar refreshes saved stash URLs across views and copies them in full", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const copies = await observeClipboard(context);
  const fixture = await sidebarFixture(context);
  const first = await fixture.open();
  const second = await fixture.open();
  const url = `https://fixture.test/${"long".repeat(90)}?a=1&b=2#event`;

  await fixture.capture("original", url);
  await first.locator(".stash-header .stash-menu-toggle").click();
  await second.locator(".stash-header .stash-menu-toggle").click();
  await expect(first.getByText("No investigation URL.")).toBeVisible();
  await expect(second.getByText("No investigation URL.")).toBeVisible();

  await fixture.send({ type: "stash-create", creationUrl: url });
  await expect(first.locator(".stash-url-link")).toHaveText(url);
  await expect(second.locator(".stash-url-link")).toHaveText(url);
  await expect(first.locator(".stash-display-name")).toHaveCount(2);
  await fixture.send({ type: "stash-create", creationUrl: url });
  await expect(second.locator(".stash-display-name")).toHaveCount(2);
  expect(
    await second.locator("html").evaluate((root) => root.scrollWidth),
  ).toBe(sidebarWidth);

  expect(
    await second
      .locator(".stash-url-link")
      .evaluate(
        (element) =>
          element.scrollWidth > element.clientWidth &&
          getComputedStyle(element).textOverflow === "ellipsis",
      ),
  ).toBe(true);
  await second.locator(".stash-header .stash-menu-toggle").click();
  const copy = second.getByRole("button", { name: "Copy URL", exact: true });
  await copy.focus();
  await second.keyboard.press("Enter");
  await expect.poll(() => copies).toEqual([url]);
  const actions = second.locator(".stash-header .stash-menu-toggle");
  await expect(actions).toBeFocused();
  await expect(copy).toBeHidden();
  await expect(
    second.locator(".toast").getByText("URL copied.", { exact: true }),
  ).toBeVisible();

  await actions.press("Enter");
  await second.getByRole("button", { name: "Remove URL" }).click();
  await expect(first.locator(".stash-url-link")).toHaveCount(0);
  await expect(second.locator(".stash-url-link")).toHaveCount(0);
  await fixture.capture("next", url);
  await expect(second.getByText("No investigation URL.")).toBeVisible();
});

test("competing URL edits invalidate a pending stash deletion", async ({
  context,
}) => {
  test.setTimeout(60_000);
  const fixture = await sidebarFixture(context);
  const expectedUrl = "https://fixture.test/?case=1#one";
  const { state } = await fixture.send({
    type: "stash-create",
    creationUrl: expectedUrl,
  });
  const id = state.activeId;
  const sidebar = await fixture.open();
  await sidebar.locator(".stash-header .stash-menu-toggle").click();
  const remove = sidebar.locator(`#delete-stash-${id}`);
  const confirm = sidebar
    .getByRole("dialog")
    .getByRole("button", { name: "Delete stash" });
  await remove.click();
  await expect(confirm).toBeVisible();

  const edit = (url: string) =>
    fixture.send({
      type: "stash-url-edit",
      id,
      urlEdit: { expectedUrl, expectedSource: "observed", url },
    });
  const urls = [expectedUrl + "a", expectedUrl + "b"];
  const results = await Promise.all(urls.map(edit));
  expect(results.map((result) => result.status).sort()).toEqual([
    "Conflict",
    "Saved",
  ]);
  const winner = urls[results.findIndex((result) => result.status === "Saved")];
  await confirm.click();
  await expect(
    sidebar.getByText(messages.stashDeleteChanged.message),
  ).toBeVisible();
  await expect(sidebar.locator(".stash-url-link")).toHaveText(winner);
  expect((await fixture.send({ type: "stash-read" })).state.activeId).toBe(id);
  await remove.click();
  await confirm.click();
  await expect(sidebar.locator(".stash-url-link")).toHaveCount(0);
  expect((await fixture.send({ type: "stash-read" })).state.activeId).not.toBe(
    id,
  );
});
