// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, loadScript, test } from "./coverage-fixture";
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
                  initialized: fixture.initialized,
                });
          },
        },
      },
    });
  }, messages);
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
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

test("a rejected key stays editable and a successful retry names the initialized stash", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    Reflect.get(globalThis, "captureFixture").status = "InvalidKey";
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await input.fill("Source IP");
  await input.press("Enter");
  await expect(page.getByRole("alert")).toContainText("without tabs");
  await expect(input).toHaveValue("Source IP");
  await expect(input).toBeEditable();

  await page.evaluate(() => {
    Object.assign(Reflect.get(globalThis, "captureFixture"), {
      status: "Saved",
      initialized: true,
    });
  });
  await input.press("Enter");
  await expect(input).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(
    "Created Stash 1, made it active, and saved the pair.",
  );
});

test("Ctrl latches across a cross-element selection and drafts are discardable", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await prepare(page);
  await page.mouse.move(20, 20);
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.keyboard.up("Control");
  await selectText(page);
  await page.mouse.up();
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(input).toBeFocused();
  const prompt = page.getByRole("form", { name: "SOCStash" });
  await expect(prompt.getByRole("button", { name: "Save" })).toHaveCSS(
    "background-color",
    "rgb(8, 116, 76)",
  );
  const valueBottom = await page
    .locator("#value")
    .evaluate((element) => element.getBoundingClientRect().bottom);
  expect(
    await prompt.evaluate((form) => form.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(valueBottom);
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(0);
});

test("keyboard capture fits above a selection near the viewport edge and saves its full value", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 380 });
  await page.emulateMedia({ colorScheme: "dark" });
  await prepare(page);
  const value = "alert.example.org/".repeat(32);
  await page.locator("#value").evaluate((element, text) => {
    element.textContent = text;
    element.style.cssText =
      "position:fixed;bottom:0;right:4px;width:110px;white-space:nowrap;overflow:hidden";
  }, value);
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const prompt = page.getByRole("form", { name: "SOCStash" });
  const input = prompt.getByRole("textbox", { name: "Field name" });
  const save = prompt.getByRole("button", { name: "Save" });
  await expect(input).toBeFocused();
  await expect(save).toHaveCSS("background-color", "rgb(118, 225, 173)");
  await expect(prompt.getByText(value)).toHaveCSS("text-overflow", "ellipsis");
  await input.press("Enter");
  await expect(prompt.getByRole("alert")).toContainText("without tabs");
  await expect(prompt).toBeInViewport({ ratio: 1 });
  await expect(save).toBeInViewport({ ratio: 1 });
  const valueTop = await page
    .locator("#value")
    .evaluate((element) => element.getBoundingClientRect().top);
  expect(
    await prompt.evaluate((form) => form.getBoundingClientRect().bottom),
  ).toBeLessThanOrEqual(valueTop);
  await input.fill("alert.url");
  await save.click();
  await expect(prompt).toHaveCount(0);
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.value,
    ),
  ).toBe(value);
});

test("forced colors preserve keyboard cancellation without styling the page", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await prepare(page);
  const outside = page.getByRole("button", { name: "Outside" });
  const appearance = () =>
    outside.evaluate((button) => {
      const style = getComputedStyle(button);
      return [style.padding, style.borderRadius, style.fontSize];
    });
  const original = await appearance();
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(input).toBeFocused();
  await expect(input).not.toHaveCSS("outline-style", "none");
  expect(await appearance()).toEqual(original);
  await page.keyboard.press("Tab");
  const cancel = page.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await expect(cancel).not.toHaveCSS("border-top-style", "none");
  await page.keyboard.press("Enter");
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

test("keyboard capture uses only selected live field text without inferring a key", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    const field = document.createElement("textarea");
    field.name = "ignore";
    field.dataset.type = "Number";
    field.value = "before 007\t8\n9 after";
    root.append(field);
    field.focus();
    field.setSelectionRange(7, 14);
  });
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await expect(input).toHaveValue("");
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft).toMatchObject({
    key: "manual",
    value: "007\t8\n9",
    rawType: "Number",
    typeCategory: "number",
  });
});

test("one mixed selection includes current visible values in order and excludes secrets", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    root.innerHTML =
      'a<input value="old"><input type="password" value="secret">b<textarea>authored</textarea>' +
      "<span hidden>hidden</span>c<select><option>first</option><option selected>current</option></select>d";
    root.querySelector("input")!.value = "007";
    root.querySelector("textarea")!.value = "line\nnext";
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("textbox", { name: "Field name" });
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft.value).toBe("a007bline\nnextccurrentd");
});

test("password selections never open a capture prompt", async ({ page }) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    const field = document.createElement("input");
    field.type = "password";
    field.value = "secret";
    root.append(field);
    field.focus();
    field.select();
  });
  await page.keyboard.press("Control+Shift+x");
  await expect(page.getByRole("textbox", { name: "Field name" })).toHaveCount(
    0,
  );
});
