// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import { expect, test, type Page } from "@playwright/test";
import messages from "../../../src/SOCStash.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

async function prepare(page: Page) {
  await page.setContent(
    '<p id="value"><span>first</span>  <span>second</span></p><button>Outside</button>',
  );
  await page.evaluate((strings) => {
    Object.assign(globalThis, {
      captureFixture: { status: "Duplicate", count: 0 },
      browser: {
        i18n: {
          getMessage: (key: keyof typeof strings, value?: string) =>
            strings[key].message.replace("$1", value ?? ""),
        },
        runtime: {
          connect: () => ({
            onMessage: {
              addListener: (listener: (message: { type: string }) => void) =>
                listener({ type: "capture-ready" }),
            },
            onDisconnect: { addListener: () => undefined },
          }),
          sendMessage: (request: unknown) => {
            const fixture = Reflect.get(globalThis, "captureFixture");
            fixture.count += 1;
            fixture.request = request;
            return fixture.status === "Fail"
              ? Promise.reject(new Error("No response"))
              : Promise.resolve({
                  status: fixture.status,
                  stashNumber: 1,
                  stashName: fixture.stashName,
                });
          },
        },
      },
    });
  }, messages);
  await page.addScriptTag({
    path: "src/SOCStash.Firefox/wwwroot/js/activation/instrumentation.js",
  });
}

async function selectText(page: Page) {
  await page.locator("#value").evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  });
}

test("Ctrl latches across a cross-element selection and drafts are discardable", async ({
  page,
}) => {
  await prepare(page);
  await page.mouse.move(20, 20);
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.keyboard.up("Control");
  await selectText(page);
  await page.mouse.up();
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(input).toBeFocused();
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(0);
});

test("keyboard capture reports validation, duplicate, and unconfirmed results", async ({
  page,
}) => {
  await prepare(page);
  const input = page.getByRole("textbox", { name: "Field name" });
  await selectText(page);
  await page.keyboard.press("Alt+Shift+c");
  await expect(input).toHaveCount(0);
  await page.keyboard.press("Control+Shift+x");
  await input.fill("bad\tkey");
  await input.press("Enter");
  await expect(page.getByRole("alert")).toContainText("without tabs");
  await input.fill("Source IP");
  await input.press("Enter");
  await expect(page.getByRole("status")).toContainText("already in Stash 1");
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.key,
    ),
  ).toBe("Source IP");
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.value,
    ),
  ).toBe("first second");

  await page.evaluate(() => {
    Reflect.get(globalThis, "captureFixture").status = "Fail";
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  await input.fill("event.id");
  await input.press("Enter");
  await expect(page.getByRole("status")).toContainText(
    "Could not confirm the save",
  );
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(2);
});

test("oversized selections stay dismissible without sending a write", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((element) => {
    element.textContent = "é".repeat(4097);
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(page.getByRole("alert")).toContainText("exceeds 8 KiB");
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(0);
});

test("scripted gestures and saves do not submit a capture", async ({
  page,
}) => {
  await prepare(page);
  await selectText(page);
  await page.locator("#value").dispatchEvent("keydown", {
    ctrlKey: true,
    shiftKey: true,
    code: "KeyX",
  });
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(input).toHaveCount(0);

  await page.keyboard.press("Control+Shift+x");
  await input.fill("field");
  await input.dispatchEvent("keydown", { key: "Enter" });
  await page.getByRole("button", { name: "Save" }).dispatchEvent("click");
  await expect(input).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(0);
});

test("manual capture feedback renders a literal committed stash name", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    Object.assign(Reflect.get(globalThis, "captureFixture"), {
      status: "Saved",
      stashName: "<Incident {2}>",
    });
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await input.fill("field");
  await input.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Saved to <Incident {2}>.");
});
