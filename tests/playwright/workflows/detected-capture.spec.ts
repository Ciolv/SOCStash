// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

import type { Page } from "@playwright/test";
import { expect, loadScript, test } from "./coverage-fixture";
import messages from "../../../src/SOCStash.Browser.Firefox/wwwroot/_locales/en/messages.json" with { type: "json" };

const tableRow =
  '<table><tbody><tr><th scope="row">source.ip</th><td>192.0.2.42</td></tr></tbody></table>';

async function prepare(
  page: Page,
  html = '<label for="ip">Source IP:</label><input id="ip" value="10.0.0.1">',
) {
  await page.setContent(html);
  await page.evaluate((strings) => {
    Reflect.set(globalThis, "captured", []);
    Reflect.set(globalThis, "browser", {
      i18n: {
        getMessage: (key: keyof typeof strings) => strings[key]?.message ?? "",
      },
      runtime: {
        connect: () => ({
          onMessage: {
            addListener: (
              listener: (message: { type: string; url?: string }) => void,
            ) => {
              Reflect.set(globalThis, "captureControl", listener);
              listener({ type: "capture-ready", url: location.href });
            },
          },
          onDisconnect: { addListener() {} },
        }),
        sendMessage: (request: unknown) => {
          Reflect.get(globalThis, "captured").push(request);
          if (Reflect.get(globalThis, "captureFailure"))
            return Promise.reject(new Error("fixture failure"));
          return Promise.resolve({
            status: Reflect.get(globalThis, "captureStatus") ?? "Saved",
            stashNumber: 1,
            stashName: Reflect.get(globalThis, "captureStashName"),
            initialized: Reflect.get(globalThis, "captureInitialized"),
          });
        },
      },
    });
  }, messages);
  await loadScript(page, "capture/detection.js");
  await loadScript(page, "activation/instrumentation.js");
  await loadScript(page, "activation/url-gate.js");
}

async function setAppearance(page: Page, theme: "light" | "dark" | "system") {
  await page.evaluate((theme) => {
    const notify = Reflect.get(globalThis, "captureControl");
    notify({ type: "capture-theme", theme });
  }, theme);
}

test("Ctrl outlines respect appearance changes without obscuring text", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await prepare(page);
  await page.keyboard.down("Control");
  const ring = page.locator("div[aria-hidden=true] >> css=div").first();
  await expect(ring).toHaveCSS("border-top-color", "rgb(118, 225, 173)");
  await expect(ring).toHaveCSS("pointer-events", "none");
  await expect(ring).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(ring).not.toHaveCSS("border-radius", "0px");
  await expect(ring).not.toHaveCSS("box-shadow", "none");
  await setAppearance(page, "light");
  await expect(ring).toHaveCSS("border-top-color", "rgb(8, 116, 76)");
  await page.keyboard.up("Control");
  await expect(ring).toHaveCount(0);
});

test("Ctrl outlines retain a system boundary in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await prepare(page);
  await page.keyboard.down("Control");
  const ring = page.locator("div[aria-hidden=true] >> css=div").first();
  await expect(ring).toHaveCSS("border-top-width", "2px");
  const frame = await ring.boundingBox();
  const caption = await page.locator("label").boundingBox();
  expect(frame!.x + 2).toBeLessThan(caption!.x);
  await expect(ring).toHaveCSS(
    "border-top-color",
    await page
      .locator("label")
      .evaluate((label) => getComputedStyle(label).color),
  );
  await page.keyboard.up("Control");
});

test("modifier highlights and captures an explicitly labeled value", async ({
  page,
}) => {
  await prepare(page);
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines.first()).toBeVisible();
  await page.locator("label").click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(globalThis, "captured").length))
    .toBe(1);
  const request = await page.evaluate(
    () => Reflect.get(globalThis, "captured")[0],
  );
  expect(request.type).toBe("stash-append-detected");
  expect(request.detectedDraft.key).toBe("Source IP:");
  expect(request.detectedDraft.value).toBe("10.0.0.1");
  await page.keyboard.up("Control");
});

for (const cell of ["th", "td"]) {
  test(`Ctrl-click on a table ${cell} captures the entire pair`, async ({
    page,
  }) => {
    await prepare(page, tableRow);
    await page.keyboard.down("Control");
    await page.locator(cell).click();
    await page.keyboard.up("Control");
    await expect(page.getByRole("textbox", { name: "Field name" })).toHaveCount(
      0,
    );
    expect(
      await page.evaluate(() => Reflect.get(globalThis, "captured")),
    ).toMatchObject([
      {
        type: "stash-append-detected",
        detectedDraft: { key: "source.ip", value: "192.0.2.42" },
      },
    ]);
  });
}

for (const target of ["label", "td"]) {
  test(`Ctrl-drag over a ${target} opens manual capture instead of capturing the pair`, async ({
    page,
  }) => {
    await prepare(page, target === "td" ? tableRow : undefined);
    const box = await page.locator(target).boundingBox();
    if (!box) throw new Error("Missing target geometry");
    await page.keyboard.down("Control");
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, {
      steps: 8,
    });
    await page.mouse.up();
    await page.keyboard.up("Control");
    await expect(
      page.getByRole("textbox", { name: "Field name" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => Reflect.get(globalThis, "captured").length),
    ).toBe(0);
    await page.getByRole("textbox", { name: "Field name" }).press("Escape");
  });
}

test("chooser cancellation restores focus and scripted events do not capture", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("input").focus();
  await page.keyboard.press("Control+Shift+Space");
  const candidate = page.getByRole("button", { name: "Source IP: 10.0.0.1" });
  await expect(candidate).toBeFocused();
  await candidate.press("Escape");
  await expect(page.locator("input")).toBeFocused();
  await page
    .locator("label")
    .dispatchEvent("pointerdown", { button: 0, ctrlKey: true });
  await page
    .locator("label")
    .dispatchEvent("pointerup", { button: 0, ctrlKey: true });
  await page
    .locator("label")
    .dispatchEvent("click", { button: 0, ctrlKey: true });
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").length),
  ).toBe(0);
});

test("clicking outside dismisses the chooser and keeps the page click", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    const target = document.createElement("input");
    target.id = "outside";
    target.style.marginTop = "400px";
    target.onpointerdown = (event) => event.stopPropagation();
    document.body.append(target);
  });
  const outside = page.locator("#outside");
  const chooser = page.getByRole("group");
  await page.locator("#ip").focus();
  await page.keyboard.press("Control+Shift+Space");
  await expect(chooser.getByRole("button")).toBeFocused();
  await outside.click();
  await expect(chooser).toHaveCount(0);
  await expect(outside).toBeFocused();
  await page.keyboard.press("Control+Shift+Space");
  await chooser.getByRole("heading").click();
  await expect(chooser).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(chooser).toHaveCount(0);
  await expect(outside).toBeFocused();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toEqual([]);
  await page.keyboard.press("Control+Shift+Space");
  await chooser.getByRole("button").click();
  await expect(chooser).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => Reflect.get(globalThis, "captured").length))
    .toBe(1);
});

test("detected capture announces a newly active stash only on creation", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() =>
    Reflect.set(globalThis, "captureInitialized", true),
  );
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toHaveText(
    "Created Stash 1, made it active, and saved Source IP: 10.0.0.1.",
  );

  await page.evaluate(() =>
    Reflect.set(globalThis, "captureInitialized", false),
  );
  await page.locator("input").fill("10.0.0.2");
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toHaveText(
    "Saved Source IP: 10.0.0.2 to Stash 1.",
  );
});

test("a failed capture does not claim success", async ({ page }) => {
  await prepare(page);
  await page.evaluate(() => Reflect.set(globalThis, "captureFailure", true));
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(
    page.locator(".toast-stack [aria-live=assertive]"),
  ).toContainText("Could not confirm");
  await expect(page.locator(".toast").first()).toHaveAttribute(
    "data-outcome",
    "error",
  );
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").length),
  ).toBe(1);
});

test("duplicate and oversized outcomes are reported without success", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() =>
    Reflect.set(globalThis, "captureStatus", "Duplicate"),
  );
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toContainText("already in Stash 1");
  await expect(page.locator(".toast").first()).toHaveAttribute(
    "data-outcome",
    "notice",
  );
  await page.evaluate(() =>
    Reflect.set(globalThis, "captureStatus", "ValueTooLarge"),
  );
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(
    page.locator(".toast-stack [aria-live=assertive]"),
  ).toContainText("exceeds 8 KiB");
});

test("the chooser shares the capture theme and isolates its field rows", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await prepare(
    page,
    "<style>button { color: red !important }</style>" +
      '<label for="ip">Source IP:</label><input id="ip" value="192.0.2.42">' +
      '<label for="host">Host:</label><input id="host" value="workstation-07">',
  );
  const title = "Choose a field to capture";
  const panel = page.getByRole("group", { name: title });
  const first = panel.getByRole("button").first();
  const last = panel.getByRole("button").last();
  await page.keyboard.press("Control+Shift+Space");
  await expect(panel.getByRole("heading", { name: title })).toBeVisible();
  await expect(panel).toHaveCSS("background-color", "rgb(27, 41, 37)");
  await expect(first).toHaveCSS("outline-color", "rgb(118, 225, 173)");
  await expect(first).toHaveCSS("color", "rgb(234, 246, 240)");
  await expect(first.locator("strong")).toHaveText("Source IP:");
  expect((await first.boundingBox())?.width).toBe(
    (await last.boundingBox())?.width,
  );
  await page.keyboard.press("Tab");
  await expect(last).toBeFocused();
  await page.keyboard.press("Escape");
  await setAppearance(page, "light");
  await page.keyboard.press("Control+Shift+Space");
  await expect(panel).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(first).toHaveCSS("outline-color", "rgb(8, 116, 76)");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(first).toHaveCSS("outline-width", "2px");
  await expect(first).toHaveCSS("outline-style", "solid");
});

test("capture follows SOCStash appearance over page and browser colors", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await prepare(page);
  await page.evaluate(() => {
    document.documentElement.style.colorScheme = "light";
    const notify = Reflect.get(globalThis, "captureControl");
    notify({ type: "capture-idle" });
    notify({ type: "capture-ready", url: location.href, theme: "dark" });
  });
  const panel = page.getByRole("group");
  const field = panel.getByRole("button");
  const dark = "rgb(27, 41, 37)";
  const light = "rgb(255, 255, 255)";
  await page.keyboard.press("Control+Shift+Space");
  await expect(panel).toHaveCSS("background-color", dark);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => {
    document.documentElement.style.colorScheme = "dark";
  });
  await setAppearance(page, "light");
  await expect(panel).toHaveCSS("background-color", light);
  await expect(field).toBeFocused();
  await setAppearance(page, "system");
  await expect(panel).toHaveCSS("background-color", dark);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(panel).toHaveCSS("background-color", light);
  await page.keyboard.press("Enter");
  await expect(page.locator(".toast")).toHaveCSS("background-color", light);
});

test("long chooser rows wrap and scroll into view on narrow pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 220, height: 360 });
  await prepare(
    page,
    '<label for="id">Event ID</label><input id="id" value="' +
      "a".repeat(160) +
      '"><label for="host">Host</label><input id="host" value="desktop">',
  );
  await page.keyboard.press("Control+Shift+Space");
  const panel = page.getByRole("group");
  const rows = panel.getByRole("button");
  await expect(rows).toHaveCount(2);
  expect(await panel.evaluate((p) => p.scrollWidth <= p.clientWidth)).toBe(
    true,
  );
  await page.keyboard.press("Tab");
  await expect(rows.last()).toBeFocused();
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Host: desktop");
});

test("large values leave the chooser title and capture destination visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 420 });
  const value = "node-".repeat(1024);
  await prepare(
    page,
    `<label for="id">Event</label><input id="id" value="${value}">` +
      '<label for="host">Host</label><input id="host" value="desktop">',
  );
  await page.keyboard.press("Control+Shift+Space");
  const panel = page.getByRole("group");
  const rows = panel.getByRole("button");
  await expect(rows.first()).toHaveAccessibleName(`Event: ${value}`);
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Tab");
  await expect(rows.last()).toBeFocused();
  await expect(panel.getByRole("heading")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  const notice = page.locator(".toast");
  await expect(notice).toContainText("to Stash 1.");
  await expect(notice).toHaveAttribute("data-outcome", "success");
  expect(
    await notice.evaluate((el) => el.scrollHeight <= el.clientHeight),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => Reflect.get(globalThis, "captured")[0].detectedDraft.value,
    ),
  ).toBe(value);
});

test("the Firefox Downloads shortcut leaves the chooser closed", async ({
  page,
}) => {
  await prepare(page);
  await page.keyboard.press("Control+Shift+Y");
  await expect(page.getByRole("group")).toHaveCount(0);
});

test("keyboard chooser captures a pair and plain clicks do not capture", async ({
  page,
}) => {
  await prepare(page);
  await page.locator("input").click();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").length),
  ).toBe(0);
  await page.keyboard.press("Control+Shift+Space");
  const candidate = page.getByRole("button", { name: "Source IP: 10.0.0.1" });
  await expect(candidate).toBeFocused();
  await candidate.press("Enter");
  await expect
    .poll(() => page.evaluate(() => Reflect.get(globalThis, "captured").length))
    .toBe(1);
});

test("highlights follow DOM changes and disappear on revocation", async ({
  page,
}) => {
  await prepare(page);
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines.first()).toBeVisible();
  await page.locator("input").evaluate((element: HTMLInputElement) => {
    element.value = "";
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(outlines).toHaveCount(0);
  await page.locator("input").evaluate((element: HTMLInputElement) => {
    element.value = "changed";
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(outlines.first()).toBeVisible();
  await page.locator("label").evaluate((element) => {
    element.textContent = "";
  });
  await expect(outlines).toHaveCount(0);
  await page.locator("label").evaluate((element) => {
    element.textContent = "Source IP:";
  });
  await expect(outlines.first()).toBeVisible();
  await page.evaluate(() =>
    Reflect.get(globalThis, "captureControl")({ type: "capture-stop" }),
  );
  await expect(outlines).toHaveCount(0);
  await page.locator("label").click();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").length),
  ).toBe(0);
  await page.keyboard.up("Control");
});

test("a field removed while the chooser is open cannot be captured", async ({
  page,
}) => {
  await prepare(page);
  await page.keyboard.press("Control+Shift+Space");
  const candidate = page.getByRole("button", { name: "Source IP: 10.0.0.1" });
  await expect(candidate).toBeFocused();
  await page.locator("input").evaluate((element) => element.remove());
  await candidate.press("Enter");
  await expect(page.locator(".toast-stack [aria-live=assertive]")).toHaveText(
    "This field is no longer available.",
  );
  await expect(candidate).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toEqual([]);
});

test("bounded discovery truncates a large candidate set", async ({ page }) => {
  await prepare(page);
  const measurement = await page.evaluate(async () => {
    const root = document.createElement("div");
    for (let index = 0; index < 600; index++) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.value = "value";
      label.textContent = `Field ${index}`;
      label.append(input);
      root.append(label);
    }
    document.body.append(root);
    const detector = Reflect.get(globalThis, "socstashDetection");
    const layoutStart = performance.now();
    root.getBoundingClientRect();
    const layout = performance.now() - layoutStart;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const start = performance.now();
    const count = detector.detectCandidates().length;
    return { count, elapsed: performance.now() - start, layout };
  });
  console.log("Browser layout and settled discovery (ms)", measurement);
  expect(measurement.count).toBeLessThanOrEqual(500);
  expect(measurement.elapsed).toBeLessThanOrEqual(50);
});

test("highlights re-anchor on scroll and resize without modifying page elements", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    document.body.style.height = "2000px";
    document.querySelector("label")!.style.marginTop = "200px";
    document.querySelector("label")!.style.display = "inline-block";
  });
  const before = await page
    .locator("label")
    .evaluate((element) => element.outerHTML);
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines.first()).toBeVisible();
  const first = await outlines.first().boundingBox();
  await page.evaluate(() => scrollTo(0, 100));
  await expect
    .poll(async () => (await outlines.first().boundingBox())?.y)
    .not.toBe(first?.y);
  await page.setViewportSize({ width: 900, height: 600 });
  await expect(outlines.first()).toBeVisible();
  expect(
    await page.locator("label").evaluate((element) => element.outerHTML),
  ).toBe(before);
  await page.keyboard.up("Control");
  await expect(outlines).toHaveCount(0);
});

test("separated label and value use separate outlines", async ({ page }) => {
  await prepare(page);
  await page.locator("input").evaluate((element: HTMLElement) => {
    element.style.marginLeft = "100px";
  });
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines).toHaveCount(2);
  await page.keyboard.up("Control");
  await expect(outlines).toHaveCount(0);
});

test("detected capture feedback does not interpolate placeholders in user text", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    Reflect.set(globalThis, "captureStashName", "<Investigation {0}>");
    const label = document.querySelector("label")!;
    label.textContent = "Field {1}";
  });
  await page.keyboard.down("Control");
  await page.locator("label").click();
  await page.keyboard.up("Control");
  await expect(page.getByRole("status")).toHaveText(
    "Saved Field {1}: 10.0.0.1 to <Investigation {0}>.",
  );
});

test("shortcut feedback stays non-modal and stops with page authorization", async ({
  page,
}) => {
  await prepare(page);
  const input = page.locator("#ip");
  await input.focus();
  await page.evaluate(() => {
    Reflect.get(
      globalThis,
      "captureControl",
    )({
      type: "page-feedback",
      text: "Created Stash 2 and made it active.",
    });
  });
  const status = page.getByRole("status");
  await expect(status).toHaveText("Created Stash 2 and made it active.");
  await expect(input).toBeFocused();
  await input.press("End");
  await page.keyboard.type("q");
  await expect(input).toHaveValue("10.0.0.1q");
  await page.evaluate(() => {
    const receive = Reflect.get(globalThis, "captureControl");
    receive({ type: "capture-stop" });
    receive({ type: "page-feedback", text: "Should not appear." });
  });
  await expect(status).toHaveCount(0);
});

test("nearby labels, wrapped links and definitions use live, single values", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    document.body.innerHTML =
      '<table><tr><td><label>event.id:</label></td><td><a href="#x">4, 5, 6</a></td></tr></table>' +
      '<label>user</label><input value="A"><dl><dt>active</dt><dd data-type="boolean">false</dd></dl>' +
      '<label>ambiguous</label><div><input value="A"><input value="B"></div>' +
      '<label>decoy</label><input aria-labelledby="real" value="text"><span id="real">correct</span>' +
      '<label for="other">unrelated</label><input value="ignore">';
  });
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText([
    "event.id: 4, 5, 6",
    "user: A",
    "active: false",
    "correct: text",
  ]);
  await page.keyboard.press("Escape");
  await page.keyboard.down("Control");
  await page.locator("a").click();
  await page.keyboard.up("Control");
  expect(page.url()).not.toContain("#x");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "event.id:", value: "4, 5, 6" } }]);
});

test("specific matching structural rules win and invalid or missing rules fall back", async ({
  page,
}) => {
  await prepare(page);
  const keys = await page.evaluate(() => {
    document.body.innerHTML =
      '<section><span>Profile</span><em>Specific</em><label for="f">Default</label>' +
      '<input id="f" value="007"></section>';
    const detector = Reflect.get(globalThis, "socstashDetection");
    const rule = {
      url: "*",
      container: "section",
      label: "span",
      value: "input",
    };
    const key = (...rules: unknown[]) =>
      detector.detectCandidates(document, rules)[0]?.key;
    return [
      key(),
      key({ ...rule, url: "https://elsewhere.test/*" }),
      key({ ...rule, label: "[" }),
      key({ ...rule, label: ".missing" }),
      key(rule, { ...rule, url: "about:*", label: "em" }),
    ];
  });
  expect(keys).toEqual([
    "Default",
    "Default",
    "Default",
    "Default",
    "Specific",
  ]);
});

test("table fields use named, row and column headers and capture just the chosen link", async ({
  page,
}) => {
  await prepare(page);
  await page.evaluate(() => {
    document.body.innerHTML =
      '<table><tr><th id="id">event.id:</th><td headers="id">007</td></tr>' +
      '<tr><th scope="row">host</th><td>desktop</td></tr></table>' +
      '<table><thead><tr><th scope="col">ticket</th><th scope="col">severity</th></tr></thead>' +
      '<tbody><tr><td><a href="#incident">ABC-1</a></td><td>high</td></tr></tbody></table>';
  });
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText([
    "event.id: 007",
    "host: desktop",
    "ticket: ABC-1",
    "severity: high",
  ]);
  await page.keyboard.press("Escape");
  await page.keyboard.down("Control");
  await page.locator("a").click();
  await page.keyboard.up("Control");
  expect(page.context().pages()).toHaveLength(1);
  expect(page.url()).not.toContain("#incident");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "ticket", value: "ABC-1" } }]);
});

test("table fields reject ambiguous, cross-table, guessed and compound values", async ({
  page,
}) => {
  await prepare(page);
  const candidates = await page.evaluate(() => {
    document.body.innerHTML =
      [
        '<tr><th id="other">other</th><td>no declaration</td></tr>',
        '<tr><th scope="row">wrong</th><td headers="other">cross-table</td></tr>',
        '<tr><th id="a">A</th><th id="b">B</th><td headers="a b">ambiguous</td></tr>',
        '<tr><th scope="row">shared</th><td>one</td><td>two</td></tr>',
        '<tr><td></td><th scope="col">col</th></tr><tr><th scope="row">row</th><td>both</td></tr>',
        '<tr><th scope="col" colspan="2">merged</th></tr><tr><td>one</td><td>two</td></tr>',
        '<tr><th scope="row">compound</th><td><a>A</a><a>B</a></td></tr>',
        '<tr><th scope="row">blank</th><td> </td></tr>',
        '<tr><th scope="row" hidden>hidden</th><td>hidden label</td></tr>',
        '<tr><th scope="row">lower</th><td aria-labelledby="preferred">single</td></tr>',
      ]
        .map((row) => "<table>" + row + "</table>")
        .join("") + '<span id="preferred">preferred</span>';
    return Reflect.get(globalThis, "socstashDetection")
      .detectCandidates()
      .map(({ key, text }: { key: string; text: string }) => [key, text]);
  });
  expect(candidates).toEqual([["preferred", "single"]]);
});

test("ancestor clipping excludes hidden labels and fields until exposed", async ({
  page,
}) => {
  await prepare(
    page,
    '<label for="field">Host</label>' +
      '<div id="clip" style="overflow:hidden;width:60px;border:4px solid">' +
      '<span><input id="field" style="margin-left:60px" value="desktop"></span></div>' +
      '<div style="overflow:hidden;height:10px"><div style="padding-top:12px">' +
      '<label for="other">Hidden</label></div></div><input id="other" value="unavailable">' +
      '<label for="wide">Disjoint clips</label><div style="width:60px;overflow:hidden">' +
      '<div style="margin-left:90px;width:40px;overflow:hidden">' +
      '<input id="wide" value="blocked" style="margin-left:-80px;width:130px"></div></div>',
  );
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines).toHaveCount(0);
  await page.keyboard.up("Control");
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveCount(0);

  await page.locator("#clip").evaluate((box) => box.scrollTo(30, 0));
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText(["Host: desktop"]);
  await page.locator("#clip").evaluate((box) => box.scrollTo(0, 0));
  await page.getByRole("button").click();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toEqual([]);
});

test("visible captions exclude nested values, options and hidden text", async ({
  page,
}) => {
  await prepare(
    page,
    "<label><strong>event.</strong>risk_score:<span><output>23</output></span></label>" +
      "<label>Severity: <span><select multiple>" +
      "<option selected>Low</option><option>High</option></select></span></label>" +
      '<label>Case <span style="opacity:0">decoy</span><em>ID</em><textarea>old</textarea></label>' +
      "<label><output>Value only</output></label>" +
      '<label><span hidden>secret</span><span style="opacity:0">hidden</span><input value="42"></label>',
  );
  const candidates = await page.evaluate(() => {
    document.querySelector("select")!.selectedIndex = 1;
    document.querySelector("textarea")!.value = "updated";
    const original = document.body.innerHTML;
    const pairs = Reflect.get(globalThis, "socstashDetection")
      .detectCandidates()
      .map(({ key, text }: { key: string; text: string }) => [key, text]);
    return { pairs, unchanged: original === document.body.innerHTML };
  });
  expect(candidates).toEqual({
    pairs: [
      ["event.risk_score:", "23"],
      ["Severity:", "High"],
      ["Case ID", "updated"],
    ],
    unchanged: true,
  });
  await page.keyboard.press("Control+Shift+Space");
  await page.getByRole("button", { name: "Severity: High" }).click();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "Severity:", value: "High" } }]);
});

test("open shadow discovery observes changes, respects host visibility and scopes label IDs", async ({
  page,
}) => {
  await prepare(page, '<span id="title">Decoy</span><div id="host"></div>');
  await page.evaluate(() => {
    for (const mode of ["closed", "open"] as const) {
      const host = document.createElement("div");
      document.body.append(host);
      if (mode === "open") host.style.opacity = "0";
      host.attachShadow({ mode }).innerHTML =
        '<label>Excluded<input value="secret"></label>';
    }
    const inner = document.createElement("div");
    document
      .querySelector("#host")!
      .attachShadow({ mode: "open" })
      .append(inner);
    inner.attachShadow({ mode: "open" }).innerHTML =
      '<span id="title">Local</span>';
  });
  await page.keyboard.down("Control");
  const outlines = page.locator("div[aria-hidden=true] >> css=div");
  await expect(outlines).toHaveCount(0);
  await page.locator("#host").evaluate((host) => {
    const root = host.shadowRoot!.firstElementChild!.shadowRoot!;
    const input = document.createElement("input");
    input.setAttribute("aria-labelledby", "title");
    input.value = "current";
    root.append(input);
  });
  await expect(outlines).toHaveCount(1);
  await page.keyboard.up("Control");
  await expect(outlines).toHaveCount(0);
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText(["Local: current"]);
  await page.getByRole("button").click();
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "Local", value: "current" } }]);
});

test("site confirmations follow the configured corner without blocking adjacent Ctrl-clicks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 480, height: 360 });
  await prepare(
    page,
    `
    <div style="position:fixed;right:20px;bottom:40px">
      <label for="id">Event ID</label><input id="id" value="42"><br>
      <label for="host">Host name</label><input id="host" value="web-01">
    </div>`,
  );
  const stack = page.getByRole("region", { name: "Notifications" });
  const announcements = stack.getByRole("status");
  await expect(announcements).toHaveAttribute("aria-atomic", "true");
  await page.keyboard.down("Control");
  await page.locator("label").first().click();
  await expect(announcements).toHaveText("Saved Event ID: 42 to Stash 1.");
  await page.locator("label").last().click({ timeout: 1500 });
  await page.keyboard.up("Control");
  await expect(announcements).toHaveText("Saved Host name: web-01 to Stash 1.");
  await expect(stack.locator(".toast span")).toHaveText([
    "Saved Host name: web-01 to Stash 1.",
    "Saved Event ID: 42 to Stash 1.",
  ]);
  const check = async (position: string) => {
    const rect = (await stack.boundingBox())!;
    expect(
      position.endsWith("left") ? rect.x : 480 - rect.x - rect.width,
    ).toBeCloseTo(8);
    expect(
      position.startsWith("top") ? rect.y : 360 - rect.y - rect.height,
    ).toBeCloseTo(8);
  };
  await check("bottom-right");
  for (const position of [
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
  ]) {
    await page.evaluate(
      (position) =>
        Reflect.get(
          globalThis,
          "captureControl",
        )({ type: "capture-position", position }),
      position,
    );
    await check(position);
  }
});

test("site feedback stacks and grants five fresh seconds after review", async ({
  page,
}) => {
  await page.clock.install();
  await prepare(page);
  await page.evaluate(() => {
    const notify = Reflect.get(globalThis, "captureControl");
    for (let i = 1; i <= 7; i++)
      notify({ type: "page-feedback", text: "Saved " + i });
  });
  const stack = page.getByRole("region", { name: "Notifications" });
  const rows = stack.locator(".toast:visible span");
  await expect(rows).toHaveText([
    "Saved 7",
    "Saved 6",
    "Saved 5",
    "Saved 4",
    "Saved 3",
  ]);
  await rows.last().click();
  await expect(rows).toHaveCount(7);
  await page.mouse.move(10, 10);
  await page.clock.fastForward(6000);
  await stack.getByText("Collapse notifications").click();
  const close = stack
    .getByRole("button", { name: "Dismiss notification" })
    .first();
  await expect(close).toHaveAccessibleDescription("Saved 7");
  await close.press("Enter");
  await expect(close).toBeFocused();
  await expect(stack.getByRole("status")).toBeEmpty();
  await expect(rows.first()).toHaveText("Saved 6");
  await page.locator("#ip").focus();
  await rows.first().hover();
  await page.clock.fastForward(6000);
  await expect(rows).toHaveCount(5);
  const clear = stack.getByText("Clear all notifications");
  await clear.focus();
  await page.mouse.move(10, 10);
  await page.clock.fastForward(6000);
  await expect(rows).toHaveCount(5);
  await page.locator("#ip").focus();
  await page.clock.fastForward(4500);
  await expect(rows).toHaveCount(5);
  await page.clock.fastForward(600);
  await expect(rows).toHaveCount(0);
  await page.evaluate(() => {
    const notify = Reflect.get(globalThis, "captureControl");
    for (let i = 0; i < 2; i++)
      notify({ type: "page-feedback", text: "Saved again" });
  });
  await expect(rows).toHaveCount(2);
  await clear.press("Enter");
  await expect(rows).toHaveCount(0);
  await expect(page.locator("#ip")).toBeFocused();
});

async function kibana(page: Page, route: string, html: string) {
  await page.route("https://kibana.example/**", (r) =>
    r.fulfill({ contentType: "text/html", body: "<html></html>" }),
  );
  await page.goto("https://kibana.example/app/" + route);
  await prepare(page, "<section>".repeat(14) + html + "</section>".repeat(14));
}

for (const route of ["discover#/", "security/alerts", "security/timelines"]) {
  test(
    "Kibana " +
      route +
      " offers each value without turning the header into a capture target",
    async ({ page }) => {
      const row = (text: string) =>
        '<div role="row"><div role="gridcell" data-gridcell-column-id="host.name">' +
        '<div data-datagrid-cellcontent="true"><a href="#normal">' +
        text +
        "</a></div>" +
        '<span aria-hidden="true">↵</span></div></div>';
      await kibana(
        page,
        route,
        '<div role="grid" data-test-subj="euiDataGridBody">' +
          '<div role="columnheader" data-gridcell-column-id="host.name">' +
          '<div class="euiDataGridHeaderCell__content">' +
          '<span class="kbnFieldIcon">' +
          '<svg width="16" height="16" role="img" aria-label="Keyword"><title>Keyword</title></svg></span>' +
          '<span data-test-subj="unifiedDataTableColumnTitle">Host</span></div>' +
          '<button aria-label="Column actions"></button></div>' +
          row("workstation") +
          row("laptop") +
          "</div>",
      );
      const initial = await page.locator("body").innerHTML();
      await page.keyboard.down("Control");
      await expect(
        page.locator("div[aria-hidden=true] >> css=div"),
      ).toHaveCount(3);
      await page.getByText("Host", { exact: true }).click();
      await page.getByText("laptop", { exact: true }).click();
      await page.keyboard.up("Control");
      expect(
        await page.evaluate(() => Reflect.get(globalThis, "captured")),
      ).toMatchObject([{ detectedDraft: { key: "Host", value: "laptop" } }]);
      expect(page.url()).not.toContain("#normal");
      await page.keyboard.press("Control+Shift+Space");
      await page
        .getByRole("button", { name: "Host: workstation" })
        .press("Enter");
      expect(
        await page.evaluate(() => Reflect.get(globalThis, "captured")),
      ).toMatchObject([
        { detectedDraft: { key: "Host", value: "laptop" } },
        {
          detectedDraft: {
            key: "Host",
            value: "workstation",
            rawType: "Keyword",
          },
        },
      ]);
      expect(await page.locator("body").innerHTML()).toEqual(initial);
      await page.getByText("laptop", { exact: true }).click();
      expect(page.url()).toContain("#normal");
    },
  );

  test(
    "Kibana refuses a recycled document detail value in the chooser on " +
      route,
    async ({ page }) => {
      await kibana(
        page,
        route,
        '<div role="grid" data-test-subj="euiDataGridBody"><div role="row">' +
          '<div role="gridcell" data-gridcell-column-id="name">' +
          '<span class="kbnDocViewer__fieldName_icon"><span class="kbnFieldIcon">' +
          '<svg width="16" height="16" role="img" aria-label="Keyword"><title>Keyword</title></svg></span></span>' +
          '<div class="kbnDocViewer__fieldName">event.id</div></div>' +
          '<div role="gridcell" data-gridcell-column-id="value"><div class="kbnDocViewer__value">007</div></div>' +
          "</div></div>",
      );
      await page.keyboard.press("Control+Shift+Space");
      const choice = page.getByRole("button", { name: "event.id: 007" });
      await expect(choice).toBeFocused();
      await page
        .locator(".kbnDocViewer__value")
        .evaluate((e) => (e.textContent = "008"));
      await choice.press("Enter");
      expect(
        await page.evaluate(() => Reflect.get(globalThis, "captured")),
      ).toEqual([]);
      await page.keyboard.press("Control+Shift+Space");
      await page.getByRole("button", { name: "event.id: 008" }).press("Enter");
      expect(
        await page.evaluate(() => Reflect.get(globalThis, "captured")),
      ).toMatchObject([
        {
          detectedDraft: { key: "event.id", value: "008", rawType: "Keyword" },
        },
      ]);
    },
  );
}

test("Kibana alert details capture the field instead of copy markers or controls", async ({
  page,
}) => {
  await kibana(
    page,
    "security/alerts?timeline=(isOpen:!t)",
    "<table><tbody><tr>" +
      "<td><button>Pin</button></td>" +
      '<td><div data-test-subj="securitySolutionFlyoutTableFieldNameCellText">event.id</div></td>' +
      '<td><div data-test-subj="event-field-event.id"><span>007</span></div><span aria-hidden="true">↵</span></td>' +
      "</tr></tbody></table>",
  );
  await page.keyboard.down("Control");
  await page.getByText("007", { exact: true }).click();
  await page.keyboard.up("Control");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "event.id", value: "007" } }]);
});

test("Kibana Summary lists expose their individual fields without a compound value", async ({
  page,
}) => {
  await kibana(
    page,
    "security/alerts?timeline=(activeTab:esql,isOpen:!t)",
    '<div data-test-subj="timeline-tab-content-esql"><div role="grid" data-test-subj="euiDataGridBody">' +
      '<div role="columnheader" data-gridcell-column-id="_source">' +
      '<div class="euiDataGridHeaderCell__content">Summary</div></div>' +
      '<div role="row"><div role="gridcell" data-gridcell-column-id="_source">' +
      '<div data-datagrid-cellcontent="true"><span>' +
      '<dl data-test-subj="discoverCellDescriptionList" data-type="inline">' +
      "<dt>hits</dt><dd>6</dd><dt>user</dt><dd>sample</dd></dl></span></div></div></div></div></div>",
  );
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText([
    "hits: 6",
    "user: sample",
  ]);
  await page.getByRole("button", { name: "hits: 6" }).press("Enter");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([
    { detectedDraft: { key: "hits", value: "6", rawType: null } },
  ]);

  await page
    .getByText("sample")
    .evaluate((node) => document.getSelection()!.selectAllChildren(node));
  await page.keyboard.press("Control+Shift+x");
  const field = page.getByRole("textbox", { name: "Field name" });
  await field.fill("user");
  await field.press("Enter");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").at(-1)),
  ).toMatchObject({
    draft: { key: "user", value: "sample", rawType: null },
  });
});

test("Kibana first-row actions preserve Rule choices and Detections navigation is excluded", async ({
  page,
}) => {
  await kibana(
    page,
    "security/alerts",
    '<div role="grid" data-test-subj="euiDataGridBody" style="width:160px">' +
      '<div role="columnheader" data-gridcell-column-id="rule">' +
      '<div class="euiDataGridHeaderCell__content">Rule</div></div>' +
      '<div role="gridcell" data-gridcell-column-id="rule" style="position:relative">' +
      '<div data-datagrid-cellcontent="true"><a href="#rule">Demo</a></div></div>' +
      '<div role="gridcell" data-gridcell-column-id="rule">' +
      '<div data-datagrid-cellcontent="true">Other</div></div></div>',
  );
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="group" aria-labelledby="views"><span id="views">Views</span>' +
        '<ul role="none"><li><a>Attacks</a></li><li><a>Alerts</a></li></ul></div>',
    );
    document.querySelector('[role="gridcell"]')!.addEventListener(
      "mouseenter",
      (event) => {
        (event.currentTarget as Element).insertAdjacentHTML(
          "beforeend",
          '<div class="euiDataGridRowCell__actionsWrapper" style="position:absolute;bottom:100%;width:100%">' +
            '<button style="width:100%">Filter</button></div>',
        );
      },
      { once: true },
    );
  });
  const first = page.getByText("Demo");
  await first.hover();
  await expect(page.getByText("Filter")).toBeVisible();
  await page.keyboard.down("Control");
  await expect(page.locator("div[aria-hidden=true] >> css=div")).toHaveCount(3);
  await first.click();
  await page.keyboard.up("Control");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "Rule", value: "Demo" } }]);
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("group").getByRole("button")).toHaveText([
    "Rule: Demo",
    "Rule: Other",
  ]);
});

test("Kibana rechecks the field declaration before saving a chooser selection", async ({
  page,
}) => {
  await kibana(
    page,
    "security/timelines",
    '<table><tr><td><span data-test-subj="securitySolutionFlyoutTableFieldNameCellIcon">' +
      '<svg width="16" height="16" role="img" aria-label="String"><title>String</title></svg></span>' +
      '<div data-test-subj="securitySolutionFlyoutTableFieldNameCellText">count</div></td>' +
      '<td><div data-test-subj="event-field-count">42</div></td></tr></table>',
  );
  await page.keyboard.press("Control+Shift+Space");
  const choice = page.getByRole("button", { name: "count: 42" });
  await expect(choice).toBeFocused();
  await page.locator("svg").evaluate((icon) => {
    icon.setAttribute("aria-label", "Number");
    icon.querySelector("title")!.textContent = "Number";
  });
  await choice.press("Enter");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toEqual([]);
  await page.keyboard.press("Control+Shift+Space");
  await choice.press("Enter");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([
    { detectedDraft: { key: "count", value: "42", rawType: "Number" } },
  ]);

  await page
    .getByText("42", { exact: true })
    .evaluate((node) => node.setAttribute("data-type", "String"));
  await page.keyboard.press("Control+Shift+Space");
  await choice.press("Enter");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured").at(-1)),
  ).toMatchObject({
    detectedDraft: { key: "count", value: "42", rawType: null },
  });
});

test("Kibana dense virtualized results retain visible fields within the discovery budget", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  const columns = Array.from({ length: 32 }, (_, i) => i);
  const headers = columns
    .map(
      (i) =>
        '<div role="columnheader" data-gridcell-column-id="' +
        i +
        '">' +
        '<span class="kbnFieldIcon"><svg width="16" height="16" role="img" aria-label="Number">' +
        '<title>Number</title></svg></span><span class="euiDataGridHeaderCell__content">Field ' +
        i +
        "</span></div>",
    )
    .join("");
  const rows = Array.from(
    { length: 70 },
    (_, row) =>
      '<div role="row" style="top:' +
      (row - 30) * 28 +
      'px">' +
      columns
        .map(
          (i) =>
            '<div role="gridcell" data-gridcell-column-id="' +
            i +
            '">' +
            '<div data-datagrid-cellcontent="true"><div><span>' +
            row +
            "." +
            i +
            "</span></div></div>" +
            '<span aria-hidden="true">↦</span></div>',
        )
        .join("") +
      "</div>",
  ).join("");
  await kibana(
    page,
    "security/alerts",
    "<style>[role=grid]{width:1000px;overflow:hidden} [role=row]{display:flex;width:3200px;margin-left:-1600px}" +
      "[role=row]>div{width:100px;display:flex;height:28px;align-items:center}" +
      ".body{position:relative;height:560px;overflow:hidden}.body [role=row]{position:absolute}</style>" +
      '<div role="grid" data-test-subj="euiDataGridBody"><div role="row">' +
      headers +
      '</div><div class="body">' +
      rows +
      "</div></div>",
  );
  const samples = await page.evaluate(async () => {
    const detector = Reflect.get(globalThis, "socstashDetection");
    const scans = [];
    await new Promise(requestAnimationFrame);
    for (let i = 0; i < 7; i++) {
      await new Promise(requestAnimationFrame);
      document.body.getBoundingClientRect();
      const start = performance.now();
      const pairs = detector.detectCandidates();
      const elapsed = performance.now() - start;
      scans.push({
        elapsed,
        values: pairs.map((item: { text: string }) => item.text) as string[],
      });
    }
    return scans;
  });
  const expected = new Set(
    Array.from(
      { length: 200 },
      (_, i) => 30 + Math.floor(i / 10) + "." + (16 + (i % 10)),
    ),
  );
  // Sample separate frames to avoid treating a scheduler pause as discovery work.
  console.table(
    samples.map((s) => ({ elapsed: s.elapsed, visible: s.values.length })),
  );
  for (const sample of samples) {
    expect(sample.values.length).toBeLessThanOrEqual(200);
    expect(sample.values.every((v) => expected.has(v))).toBe(true);
    expect(new Set(sample.values).size).toBe(sample.values.length);
  }
  expect(
    samples.filter((s) => s.elapsed <= 50 && s.values.length >= 100).length,
  ).toBeGreaterThanOrEqual(4);

  // Check clipping independently of timing, including the last row and column.
  const allVisible = await page.evaluate(() => {
    const detector = Reflect.get(globalThis, "socstashDetection");
    const now = performance.now;
    try {
      performance.now = () => 0;
      return detector
        .detectCandidates()
        .map((item: { text: string }) => item.text);
    } finally {
      performance.now = now;
    }
  });
  expect(allVisible).toEqual([...expected]);
});

test("invalid detected keys are absent from Ctrl highlights and the chooser", async ({
  page,
}) => {
  await prepare(
    page,
    "<style>label{display:block;white-space:pre}</style>" +
      '<label>:<input value="empty"></label><label>bad\tkey<input value="tab"></label>' +
      "<label>" +
      "a".repeat(129) +
      '<input value="long"></label>' +
      '<label>Valid name:<input value="valid"></label>',
  );
  await page.keyboard.down("Control");
  await expect(page.locator("div[aria-hidden=true] >> css=div")).toHaveCount(1);
  await page.keyboard.up("Control");
  await page.keyboard.press("Control+Shift+Space");
  await expect(page.getByRole("button")).toHaveText(["Valid name: valid"]);
});

for (const [status, message] of [
  ["InvalidKey", "field name"],
  ["EmptyValue", "empty"],
]) {
  test(
    "detected capture explains a known " + status + " rejection",
    async ({ page }) => {
      await prepare(page);
      await page.evaluate(
        (status) => Reflect.set(globalThis, "captureStatus", status),
        status,
      );
      await page.keyboard.down("Control");
      await page.locator("label").click();
      await page.keyboard.up("Control");
      const toast = page.locator(".toast-stack [aria-live=assertive]");
      await expect(toast).toContainText(message);
      await expect(toast).not.toContainText("Could not confirm");
    },
  );
}

test("Kibana case attachments do not offer menus, other grids or a stale tab choice", async ({
  page,
}) => {
  const grid = (text: string) =>
    '<div role="grid" data-test-subj="euiDataGridBody">' +
    '<div role="columnheader" data-gridcell-column-id="rule">' +
    '<div class="euiDataGridHeaderCell__content">Rule</div><button>Actions</button></div>' +
    '<div role="row"><div role="gridcell" data-gridcell-column-id="rule">' +
    '<div data-datagrid-cellcontent="true"><a href="#normal">' +
    text +
    "</a></div>" +
    "<button>Open alert</button></div></div></div>";
  await kibana(
    page,
    "security/cases/18f35590-208b-4ee2-9751-aea84f7343df/?tabId=attachments",
    '<div data-test-subj="case-view-alerts">' +
      grid("Demo") +
      grid("Other") +
      "</div>" +
      grid("Unrelated"),
  );
  await page.keyboard.press("Control+Shift+Space");
  const choices = page.getByRole("group").getByRole("button");
  await expect(choices).toHaveText(["Rule: Demo", "Rule: Other"]);
  await page.evaluate(() => {
    history.pushState(null, "", "?tabId=activity");
    Reflect.get(
      globalThis,
      "captureControl",
    )({ type: "capture-ready", url: location.href });
  });
  await expect(choices).toHaveCount(0);
  await page.keyboard.press("Control+Shift+Space");
  await expect(choices).toHaveCount(0);
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toEqual([]);

  await page.evaluate(() => {
    history.replaceState(null, "", "?flyoutV2=detail");
    document.body.innerHTML =
      "<table><tr><td><button>Pin</button></td>" +
      '<td><div data-test-subj="securitySolutionFlyoutTableFieldNameCellText">event.id</div></td>' +
      '<td><div data-test-subj="cellActions-renderContent-event.id">' +
      '<div data-test-subj="event-field-event.id"><span data-test-subj="formatted-field-event.id">007</span>' +
      "</div><button>Filter</button></div></td></tr></table>";
    Reflect.get(
      globalThis,
      "captureControl",
    )({ type: "capture-ready", url: location.href });
  });
  await page.keyboard.down("Control");
  await page.getByText("007", { exact: true }).click();
  await page.keyboard.up("Control");
  expect(
    await page.evaluate(() => Reflect.get(globalThis, "captured")),
  ).toMatchObject([{ detectedDraft: { key: "event.id", value: "007" } }]);
});
