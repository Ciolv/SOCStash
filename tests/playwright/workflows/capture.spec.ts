// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, loadScript, test } from "./coverage-fixture";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

async function prepare(page: Page, inspectPrompt = true) {
  // Existing markup and accessibility assertions need an inspectable prompt.
  // Leave native isolation intact for all page content and the privacy workflow below.
  if (inspectPrompt)
    await page.evaluate(() => {
      const attach = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function (options) {
        if (this instanceof HTMLElement && this.style.zIndex === "2147483647")
          return attach.call(this, { ...options, mode: "open" });
        return attach.call(this, options);
      };
    });
  await page.setContent(
    '<p id="value"><span>first</span>  <span>second</span></p><button>Outside</button>',
  );
  await page.evaluate((strings) => {
    Object.assign(globalThis, {
      captureFixture: { status: "Duplicate", count: 0, prefixes: [] },
      browser: {
        i18n: {
          getMessage: (key: keyof typeof strings, value?: string) =>
            strings[key].message.replace("$1", value ?? ""),
        },
        runtime: {
          connect: () => ({
            onMessage: {
              addListener: (
                listener: (message: { type: string; url?: string }) => void,
              ) => {
                const fixture = Reflect.get(globalThis, "captureFixture");
                fixture.notify = listener;
                if (!fixture.disconnect)
                  listener({ type: "capture-ready", url: location.href });
              },
            },
            onDisconnect: {
              addListener: (listener: () => void) => {
                Reflect.get(globalThis, "captureFixture").disconnect = listener;
              },
            },
          }),
          sendMessage: (request: { type: string; prefix?: string }) => {
            const fixture = Reflect.get(globalThis, "captureFixture");
            if (request.type === "field-suggestions") {
              fixture.prefixes.push(request.prefix);
              if (fixture.deny) return Promise.reject(new Error("Revoked"));
              return Promise.resolve(fixture.names ?? []);
            }
            fixture.count += 1;
            fixture.request = request;
            if (request.type === "stash-append" && fixture.holdAppend) {
              fixture.appends++;
              return new Promise(() => undefined);
            }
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
  await loadScript(page, "activation/url-gate.js");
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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

test("changing appearance preserves the focused manual draft", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await prepare(page);
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const prompt = page.getByRole("form", { name: "SOCStash" });
  const input = prompt.getByRole("combobox", { name: "Field name" });
  await input.fill("Event ID");
  await page.evaluate(() => {
    const fixture = Reflect.get(globalThis, "captureFixture");
    fixture.notify({ type: "capture-theme", theme: "dark" });
  });
  await expect(prompt).toHaveCSS("background-color", "rgb(27, 41, 37)");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Event ID");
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
  const input = prompt.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  await expect(
    page.locator(".toast-stack [aria-live=assertive]"),
  ).toContainText("Could not confirm the save");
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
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
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft.value).toBe("a007bline\nnextccurrentd");
});

test("mixed block selections retain line breaks and inline spacing", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    root.innerHTML =
      '<div><span>source</span>  <span>IP</span><input value="old"></div> ' +
      '<span style="display:block"><textarea>old</textarea><br>next</span>\n  ' +
      '<div><input type="password" value="secret"></div>' +
      '<div style="display:inline">last</div><span>!</span>';
    root.querySelector("input")!.value = "007";
    root.querySelector("textarea")!.value = "line\nnext";
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft.value).toBe(
    "source  IP007\nline\nnext\nnext\nlast!",
  );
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
  await expect(page.getByRole("combobox", { name: "Field name" })).toHaveCount(
    0,
  );
});

test("one capture includes disjoint mixed ranges in document order", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    root.innerHTML =
      '<span>A<input value="1"></span>skip<span>B<textarea>2</textarea></span>';
    for (const part of Array.from(root.children).reverse()) {
      const range = document.createRange();
      range.selectNodeContents(part);
      document.getSelection()!.addRange(range);
    }
  });
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft.value).toBe("A1B2");
});

test("Ctrl drag captures the selected part of a live field", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((root) => {
    root.innerHTML = '<input value="before123after">';
  });
  const control = page.locator("#value input");
  await control.hover();
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.keyboard.up("Control");
  const box = (await control.boundingBox())!;
  await page.mouse.move(box.x + 12, box.y + 8);
  await control.evaluate((element: HTMLInputElement) =>
    element.setSelectionRange(6, 9),
  );
  await page.mouse.up();
  await expect(page.locator(".capture-preview")).toHaveText("123", {
    timeout: 2000,
  });
});

async function interruptDraft(page: Page) {
  await prepare(page);
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.fill("Draft");
  await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture").disconnect(),
  );
  await expect(input).toHaveCount(0);
  return input;
}

test("a reconnect requires renewed access before the analyst can save the draft", async ({
  page,
}) => {
  const input = await interruptDraft(page);
  await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture").notify({
      type: "capture-ready",
      url: location.href,
    }),
  );
  await expect(input).toHaveValue("Draft", { timeout: 2000 });
  await expect(input).toBeFocused();
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft.key).toBe("Draft");
});

for (const reason of ["revocation", "interaction", "timeout"]) {
  test(`an interrupted draft is discarded after ${reason}`, async ({
    page,
  }) => {
    await page.clock.install();
    const input = await interruptDraft(page);
    if (reason === "revocation")
      await page.evaluate(() =>
        Reflect.get(globalThis, "captureFixture").notify({
          type: "capture-stop",
        }),
      );
    else if (reason === "interaction") await page.keyboard.press("Escape");
    else await page.clock.fastForward(5100);
    await page.evaluate(() =>
      Reflect.get(globalThis, "captureFixture").notify({
        type: "capture-ready",
        url: location.href,
      }),
    );
    await expect(input).toHaveCount(0);
    expect(
      await page.evaluate(
        () => Reflect.get(globalThis, "captureFixture").count,
      ),
    ).toBe(0);
  });
}

for (const timing of ["immediate", "after suggestions"]) {
  test(`a reconnect never restores or replays an in-flight save (${timing})`, async ({
    page,
  }) => {
    await prepare(page);
    await page.evaluate(() => {
      const fixture = Reflect.get(globalThis, "captureFixture");
      fixture.holdAppend = true;
      fixture.appends = 0;
    });
    const appends = () =>
      page.evaluate(() => Reflect.get(globalThis, "captureFixture").appends);
    await selectText(page);
    await page.keyboard.press("Control+Shift+x");
    const input = page.getByRole("combobox", { name: "Field name" });
    await input.fill("Source");
    if (timing === "after suggestions") {
      const prefixes = () =>
        page.evaluate(() => Reflect.get(globalThis, "captureFixture").prefixes);
      await expect.poll(prefixes).toContain("Source");
    }
    await input.press("Enter");
    await expect(input).not.toBeEditable();
    await expect(page.getByRole("form")).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
    expect(await appends()).toBe(1);
    await page.evaluate(() => {
      const fixture = Reflect.get(globalThis, "captureFixture");
      fixture.disconnect();
      fixture.notify({ type: "capture-ready", url: location.href });
    });
    await expect(input).toHaveCount(0);
    expect(await appends()).toBe(1);
  });
}

test("nested open shadow fields preserve focus, selected text and type", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((host) => {
    const inner = document.createElement("div");
    host.attachShadow({ mode: "open" }).append(inner);
    const field = document.createElement("textarea");
    field.dataset.type = "number";
    field.value = "before 007 after";
    inner.attachShadow({ mode: "open" }).append(field);
    field.focus();
    field.setSelectionRange(7, 10);
  });
  const input = page.getByRole("combobox", { name: "Field name" });
  await page.keyboard.press("Control+Shift+x");
  await expect(input).toBeFocused();
  await input.press("Escape");
  await expect(page.locator("textarea")).toBeFocused();
  await page.keyboard.press("Control+Shift+x");
  await input.fill("manual");
  await input.press("Enter");
  const fixture = await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture"),
  );
  expect(fixture.count).toBe(1);
  expect(fixture.request.draft).toMatchObject({
    key: "manual",
    value: "007",
    rawType: "number",
  });
});

test("manual capture accepts open shadow text and excludes closed trees", async ({
  page,
}) => {
  await prepare(page);
  const input = page.getByRole("combobox", { name: "Field name" });
  for (const mode of ["closed", "open"] as const) {
    await page.evaluate((mode) => {
      const host = document.createElement("div");
      document.body.append(host);
      const inner = document.createElement("div");
      host.attachShadow({ mode }).append(inner);
      const shadow = inner.attachShadow({ mode: "open" });
      shadow.innerHTML = "<span>selected</span>";
      const selection = document.getSelection()!;
      selection.removeAllRanges();
      const range = document.createRange();
      range.selectNodeContents(shadow.firstChild!);
      selection.addRange(range);
    }, mode);
    await page.keyboard.press("Control+Shift+x");
    await expect(input).toHaveCount(mode === "closed" ? 0 : 1);
  }
  await expect(page.locator(".capture-preview")).toHaveText("selected");
});

test("a mixed shadow range keeps direct text and current safe values", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("#value").evaluate((host) => {
    const tree = host.attachShadow({ mode: "open" });
    tree.innerHTML =
      'start<textarea>original</textarea><input type="password" value="secret">end';
    tree.querySelector("textarea")!.value = "updated";
    const range = document.createRange();
    range.selectNodeContents(tree);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await page.keyboard.press("Control+Shift+x");
  await expect(page.locator(".capture-preview")).toHaveText("startupdatedend");
});

test("the private prompt lets the analyst choose a key without exposing it to page scripts", async ({
  page,
}) => {
  await prepare(page, false);
  await page.evaluate(() => {
    Reflect.get(globalThis, "captureFixture").names = ["host.name", "host.id"];
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  await page.keyboard.insertText("ho");
  const prefixes = () =>
    page.evaluate(() => Reflect.get(globalThis, "captureFixture").prefixes);
  await expect.poll(prefixes).toEqual(["ho"]);
  const host = page.locator("html > div:focus");
  expect(await host.evaluate((node) => node.shadowRoot)).toBeNull();
  await expect(page.getByText("host.name")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect.poll(prefixes).toEqual(["ho", "ho"]);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captureFixture").count),
  ).toBe(0);
  await page.keyboard.press("Enter");
  await expect(host).toHaveCount(0);
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.key,
    ),
  ).toBe("host.name");
});

test("field suggestions require trusted input, support explicit selection and dismiss on group changes", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    document.querySelector("#value")!.textContent = "443";
    Reflect.get(globalThis, "captureFixture").names = [
      "source.ip",
      "source.port",
    ];
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  const list = page.getByRole("listbox");
  await input.fill("so");
  await expect(list.getByRole("option")).toHaveCount(2);
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await input.press("Shift+ArrowUp");
  await expect(input).not.toHaveAttribute("aria-activedescendant");
  await input.press("ArrowUp");
  await expect(input).toHaveAttribute(
    "aria-activedescendant",
    "field-choice-1",
  );
  await expect(list.getByRole("option", { selected: true })).toHaveText(
    "source.port",
  );
  await input.press("Escape");
  await expect(list).toBeHidden();
  await expect(input).toHaveValue("so");
  await input.fill("sou");
  await list.getByText("source.ip").click();
  await expect(input).toHaveValue("source.ip");
  await expect(input).toBeFocused();
  await input.fill("sour");
  await expect(list).toBeVisible();
  await page.evaluate(() =>
    Reflect.get(globalThis, "captureFixture").notify({
      type: "refresh-fields",
    }),
  );
  await expect(list).toBeHidden();
  await input.fill("source");
  await expect(list).toBeVisible();
  await input.press("Enter");
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.key,
    ),
  ).toBe("source");
});

test("late or revoked field suggestions cannot replace a typed key", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    const fixture = Reflect.get(globalThis, "captureFixture");
    fixture.names = new Promise((resolve) => {
      fixture.finish = resolve;
    });
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.fill("a");
  await expect
    .poll(() =>
      page.evaluate(() => Reflect.get(globalThis, "captureFixture").prefixes),
    )
    .toEqual(["a"]);
  await page.evaluate(
    () => (Reflect.get(globalThis, "captureFixture").names = ["client.ip"]),
  );
  await input.fill("c");
  await expect(page.getByRole("option")).toHaveText("client.ip");
  await page.evaluate(() => {
    const fixture = Reflect.get(globalThis, "captureFixture");
    fixture.finish(["alert.id"]);
    fixture.names = [];
  });
  await expect(page.getByRole("option")).toHaveText("client.ip");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(input).toHaveValue("c");
  await input.press("Enter");
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.key,
    ),
  ).toBe("c");
});

test("scripted changes cannot request names and unavailable lookup leaves free typing intact", async ({
  page,
}) => {
  await page.clock.install();
  await prepare(page);
  await page.evaluate(() => {
    Reflect.get(globalThis, "captureFixture").deny = true;
  });
  await selectText(page);
  await page.keyboard.press("Control+Shift+x");
  const input = page.getByRole("combobox", { name: "Field name" });
  await input.evaluate((field: HTMLInputElement) => {
    field.value = "private";
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  const prefixes = () =>
    page.evaluate(() => Reflect.get(globalThis, "captureFixture").prefixes);
  await page.clock.fastForward(500);
  expect(await prefixes()).toEqual([]);
  await input.fill("my own name");
  await page.clock.fastForward(500);
  expect(await prefixes()).toEqual(["my own name"]);
  await input.press("Enter");
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captureFixture").request.draft.key,
    ),
  ).toBe("my own name");
});
