// SPDX-FileCopyrightText: 2026 Ciolv
// SPDX-License-Identifier: EUPL-1.2

import { expect, loadScript, test } from "./coverage-fixture";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

test("only the current authorized route can start capture, scan or submit", async ({
  page,
}) => {
  await page.route("**/private", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<label for="ip">Host</label><input id="ip" value="server">',
    }),
  );
  await page.goto("/private");
  await page.evaluate((strings) => {
    const fixture = {
      scans: 0,
      writes: 0,
      notify: (() => {}) as (message: unknown) => void,
    };
    Reflect.set(globalThis, "gateFixture", fixture);
    Reflect.set(globalThis, "browser", {
      i18n: { getMessage: (key: keyof typeof strings) => strings[key].message },
      runtime: {
        connect: () => ({
          onMessage: {
            addListener: (listener: typeof fixture.notify) => {
              fixture.notify = listener;
            },
          },
          onDisconnect: { addListener() {} },
          postMessage() {},
        }),
        sendMessage: async (request: { type: string }) => {
          if (request.type === "field-suggestions") return [];
          fixture.writes++;
          return { status: "Saved" };
        },
      },
    });
  }, messages);
  await loadScript(page, "activation/url-gate.js");
  const check = () =>
    page.evaluate(() => {
      const fixture = Reflect.get(globalThis, "gateFixture");
      fixture.notify({
        type: "capture-ready",
        url: location.origin + "/records?case=Blue",
      });
    });
  const scans = () =>
    page.evaluate(() => Reflect.get(globalThis, "gateFixture").scans);
  await page.keyboard.press("Control");
  expect(await scans()).toBe(0);
  await page.evaluate(() => history.pushState({}, "", "/records?case=Blue"));
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await page.evaluate(() => {
    const tools = Reflect.get(globalThis, "socstashDetection");
    const detect = tools.detectCandidates;
    tools.detectCandidates = (...args: unknown[]) => {
      Reflect.get(globalThis, "gateFixture").scans++;
      return detect(...args);
    };
  });
  await check();
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines.first()).toBeVisible();
  await page.evaluate(() => {
    history.replaceState({}, "", "/records?case=blue");
    document.querySelector("label")!.textContent = "Changed";
    document.dispatchEvent(new Event("input"));
  });
  await expect(outlines).toHaveCount(0);
  await page.keyboard.up("Control");
  const previous = await scans();
  await check();
  await page.keyboard.press("Control+Shift+Space");
  expect(await scans()).toBe(previous);
  await expect(page.getByRole("group")).toHaveCount(0);
  await page.evaluate(() =>
    history.pushState({}, "", "/records?case=Blue#row"),
  );
  await check();
  await page.locator("#ip").selectText();
  await page.keyboard.press("Control+Shift+x");
  const input = page.locator("html > div:focus");
  await expect(input).toHaveCount(1);
  await page.keyboard.insertText("source");
  await page.evaluate(() => history.pushState({}, "", "/private"));
  await page.keyboard.press("Enter");
  await expect(input).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "gateFixture").writes),
  ).toBe(0);
  await page.evaluate(() => {
    const fixture = Reflect.get(globalThis, "gateFixture");
    fixture.notify({ type: "page-feedback", text: "private" });
  });
  await expect(page.getByRole("status")).toHaveCount(0);
});
